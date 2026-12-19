import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { db, getSetting, setSetting, type ScriptRow, type SegmentRow, type UserRow } from './db.js';
import { CATEGORIES, LOCAL_VARS, OMNI_VARS, ROLES, SEGMENT_COLORS, SEGMENT_ICONS, isCategory, isRole } from './catalog.js';
import {
  HttpError,
  checkPassword,
  dropSessions,
  endSession,
  hashPassword,
  loadUser,
  loginGuard,
  publicUser,
  requireRole,
  requireUser,
  startSession,
  validPassword,
} from './auth.js';

const PORT = Number(process.env.PORT || 3400);
const WEB_DIST = process.env.WEB_DIST || path.resolve(process.cwd(), '../web/dist');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // atrás do Traefik: req.secure e req.ip corretos
app.use(express.json({ limit: '256kb' }));
app.use(loadUser);

/* ── Leitura e validação ───────────────────────────── */
const str = (v: unknown, field: string, max: number, required = true) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new HttpError(400, `Preencha o campo ${field}.`);
  if (s.length > max) throw new HttpError(400, `O campo ${field} passou de ${max} caracteres.`);
  return s;
};
const email = (v: unknown) => {
  const s = str(v, 'e-mail', 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError(400, 'E-mail inválido.');
  return s;
};
const idParam = (req: Request) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador inválido.');
  return id;
};
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40) || 'objecao';

function safeTags(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

const favSet = (userId: number) =>
  new Set((db.prepare('SELECT script_id FROM favorites WHERE user_id = ?').all(userId) as { script_id: number }[]).map((r) => r.script_id));

const toScript = (r: ScriptRow, favs: Set<number>) => ({
  id: r.id,
  segmentId: r.segment_id,
  title: r.title,
  category: r.category,
  objection: r.objection,
  pain: r.pain,
  trigger: r.trigger,
  body: r.body,
  tags: safeTags(r.tags),
  favorite: favs.has(r.id),
  uses: r.uses,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});
const getScript = (id: number) => db.prepare('SELECT * FROM scripts WHERE id = ?').get(id) as ScriptRow | undefined;
const getSegment = (id: number) => db.prepare('SELECT * FROM segments WHERE id = ?').get(id) as SegmentRow | undefined;
const getUser = (id: number) => db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
const objectionExists = (key: string) => !!db.prepare('SELECT 1 FROM objections WHERE key = ?').get(key);
const scriptOut = (req: Request, id: number) => toScript(getScript(id)!, favSet(req.user!.id));

function readScript(body: any) {
  const segmentId = Number(body?.segmentId);
  if (!getSegment(segmentId)) throw new HttpError(400, 'Escolha um segmento válido.');
  if (!isCategory(body?.category)) throw new HttpError(400, 'Escolha um tipo de script válido.');
  const objection = body?.objection ? String(body.objection) : null;
  if (objection !== null && !objectionExists(objection)) throw new HttpError(400, 'Objeção inválida.');
  const tags = Array.isArray(body?.tags)
    ? [...new Set(body.tags.map((t: unknown) => String(t).trim()).filter(Boolean))].slice(0, 12).map((t) => (t as string).slice(0, 40))
    : [];
  return {
    segmentId,
    title: str(body?.title, 'título', 140),
    category: body.category as string,
    objection,
    pain: str(body?.pain, 'dor', 400, false),
    trigger: str(body?.trigger, 'fala do cliente', 300, false),
    body: str(body?.body, 'script', 6000),
    tags,
  };
}

function readSegment(body: any) {
  const icon = SEGMENT_ICONS.includes(body?.icon) ? body.icon : 'star';
  const color = SEGMENT_COLORS.includes(body?.color) ? body.color : 'navy';
  return { name: str(body?.name, 'nome', 60), icon, color };
}

const adminCount = () => (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1").get() as { n: number }).n;
const userCount = () => (db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n;

/**
 * Em produção o administrador vem das variáveis da stack (ADMIN_EMAIL/ADMIN_PASSWORD), criado só com o banco
 * sem usuários. Assim ninguém "chega primeiro" no site novo e vira administrador. Sem essas variáveis (desenvolvimento),
 * a tela de primeiro acesso cria o administrador.
 */
function bootstrapAdmin() {
  const mail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pass = process.env.ADMIN_PASSWORD ?? '';
  if (userCount() > 0 || !mail) return;
  if (pass.length < 8) throw new Error('ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.');
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(
    process.env.ADMIN_NAME?.trim() || 'Administrador',
    mail,
    hashPassword(pass),
  );
  if (process.env.COMPANY_NAME && !getSetting('company_name')) setSetting('company_name', process.env.COMPANY_NAME.trim());
  console.log(`[scriptmaster] administrador ${mail} criado a partir das variáveis de ambiente`);
}
bootstrapAdmin();
/** Primeiro acesso pela tela: só fora de produção, ou se a stack liberar de propósito. */
const webSetupAllowed = process.env.NODE_ENV !== 'production' || process.env.ALLOW_WEB_SETUP === '1';

/* ── Acesso ────────────────────────────────────────── */
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/auth/state', (req, res) => {
  res.json({ setupNeeded: webSetupAllowed && userCount() === 0, user: req.user ? publicUser(req.user) : null, company: getSetting('company_name') });
});

/** Primeiro acesso: com o banco sem usuários, quem abrir cria o administrador. */
app.post('/api/auth/setup', (req, res) => {
  if (userCount() > 0) throw new HttpError(409, 'O ScriptMaster já tem um administrador. Entre com seu usuário.');
  if (!webSetupAllowed) throw new HttpError(403, 'Defina ADMIN_EMAIL e ADMIN_PASSWORD nas variáveis da stack.');
  const name = str(req.body?.name, 'nome', 80);
  const mail = email(req.body?.email);
  const pass = validPassword(req.body?.password);
  const company = str(req.body?.company, 'empresa', 80, false);
  const { lastInsertRowid } = db
    .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')")
    .run(name, mail, hashPassword(pass));
  if (company) setSetting('company_name', company);
  startSession(req, res, Number(lastInsertRowid));
  res.status(201).json({ user: publicUser(getUser(Number(lastInsertRowid))!) });
});

app.post('/api/auth/login', (req, res) => {
  const guard = loginGuard(req);
  const mail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(mail) as UserRow | undefined;
  if (!u || !checkPassword(String(req.body?.password ?? ''), u.password_hash)) {
    guard.fail();
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  }
  if (!u.active) throw new HttpError(403, 'Seu usuário está desativado. Fale com o administrador.');
  guard.ok();
  startSession(req, res, u.id);
  res.json({ user: publicUser(u) });
});

app.post('/api/auth/logout', (req, res) => {
  endSession(req, res);
  res.status(204).end();
});

/* ── A partir daqui, só com login ──────────────────── */
app.use('/api', requireUser);

app.put('/api/me', (req, res) => {
  const name = str(req.body?.name, 'nome', 80);
  const color = SEGMENT_COLORS.includes(req.body?.color) ? req.body.color : req.user!.color;
  db.prepare('UPDATE users SET name = ?, color = ? WHERE id = ?').run(name, color, req.user!.id);
  res.json(publicUser(getUser(req.user!.id)!));
});

app.put('/api/me/password', (req, res) => {
  if (!checkPassword(String(req.body?.current ?? ''), req.user!.password_hash)) throw new HttpError(400, 'A senha atual não confere.');
  const next = validPassword(req.body?.next);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(next), req.user!.id);
  dropSessions(req.user!.id, req); // sai dos outros aparelhos
  res.status(204).end();
});

app.get('/api/data', (req, res) => {
  const favs = favSet(req.user!.id);
  const segments = db.prepare('SELECT id, name, icon, color, position FROM segments ORDER BY position, id').all();
  const scripts = (db.prepare('SELECT * FROM scripts ORDER BY id').all() as unknown as ScriptRow[]).map((r) => toScript(r, favs));
  const objections = db.prepare('SELECT key, label, keywords FROM objections ORDER BY position, label').all();
  res.json({
    segments,
    scripts,
    objections,
    settings: { companyName: getSetting('company_name') },
    me: publicUser(req.user!),
    catalog: {
      categories: CATEGORIES,
      icons: SEGMENT_ICONS,
      colors: SEGMENT_COLORS,
      roles: ROLES,
      variables: [...OMNI_VARS.map((v) => ({ ...v, source: 'omni' })), ...LOCAL_VARS.map((v) => ({ ...v, source: 'local' }))],
    },
  });
});

/* ── Scripts ───────────────────────────────────────── */
app.post('/api/scripts', requireRole('supervisor'), (req, res) => {
  const s = readScript(req.body);
  const { lastInsertRowid } = db
    .prepare(
      'INSERT INTO scripts (segment_id, title, category, objection, pain, trigger, body, tags, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .run(s.segmentId, s.title, s.category, s.objection, s.pain, s.trigger, s.body, JSON.stringify(s.tags), req.user!.id, req.user!.id);
  res.status(201).json(scriptOut(req, Number(lastInsertRowid)));
});

app.put('/api/scripts/:id', requireRole('supervisor'), (req, res) => {
  const id = idParam(req);
  if (!getScript(id)) throw new HttpError(404, 'Script não encontrado.');
  const s = readScript(req.body);
  db.prepare(
    `UPDATE scripts SET segment_id = ?, title = ?, category = ?, objection = ?, pain = ?, trigger = ?, body = ?, tags = ?,
     updated_at = datetime('now'), updated_by = ? WHERE id = ?`,
  ).run(s.segmentId, s.title, s.category, s.objection, s.pain, s.trigger, s.body, JSON.stringify(s.tags), req.user!.id, id);
  res.json(scriptOut(req, id));
});

/** Favoritos são de cada usuário. */
app.patch('/api/scripts/:id/favorite', (req, res) => {
  const id = idParam(req);
  if (!getScript(id)) throw new HttpError(404, 'Script não encontrado.');
  if (req.body?.favorite) db.prepare('INSERT OR IGNORE INTO favorites (user_id, script_id) VALUES (?, ?)').run(req.user!.id, id);
  else db.prepare('DELETE FROM favorites WHERE user_id = ? AND script_id = ?').run(req.user!.id, id);
  res.json(scriptOut(req, id));
});

/** Cada cópia conta um uso: alimenta a lista "Mais usados". */
app.post('/api/scripts/:id/use', (req, res) => {
  const id = idParam(req);
  db.prepare('UPDATE scripts SET uses = uses + 1 WHERE id = ?').run(id);
  if (!getScript(id)) throw new HttpError(404, 'Script não encontrado.');
  res.json(scriptOut(req, id));
});

app.delete('/api/scripts/:id', requireRole('supervisor'), (req, res) => {
  db.prepare('DELETE FROM scripts WHERE id = ?').run(idParam(req));
  res.status(204).end();
});

/* ── Segmentos ─────────────────────────────────────── */
app.post('/api/segments', requireRole('supervisor'), (req, res) => {
  const s = readSegment(req.body);
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM segments').get() as { pos: number };
  const { lastInsertRowid } = db.prepare('INSERT INTO segments (name, icon, color, position) VALUES (?, ?, ?, ?)').run(s.name, s.icon, s.color, pos);
  res.status(201).json(getSegment(Number(lastInsertRowid)));
});

app.put('/api/segments/:id', requireRole('supervisor'), (req, res) => {
  const id = idParam(req);
  if (!getSegment(id)) throw new HttpError(404, 'Segmento não encontrado.');
  const s = readSegment(req.body);
  db.prepare('UPDATE segments SET name = ?, icon = ?, color = ? WHERE id = ?').run(s.name, s.icon, s.color, id);
  res.json(getSegment(id));
});

app.delete('/api/segments/:id', requireRole('supervisor'), (req, res) => {
  db.prepare('DELETE FROM segments WHERE id = ?').run(idParam(req));
  res.status(204).end();
});

/* ── Objeções ("Quando o cliente diz") ─────────────── */
const getObjection = (key: string) => db.prepare('SELECT key, label, keywords FROM objections WHERE key = ?').get(key);

app.post('/api/objections', requireRole('supervisor'), (req, res) => {
  const label = str(req.body?.label, 'objeção', 80);
  const keywords = str(req.body?.keywords, 'palavras-chave', 300, false);
  const dup = db.prepare('SELECT key FROM objections WHERE lower(label) = lower(?)').get(label) as { key: string } | undefined;
  if (dup) throw new HttpError(409, 'Já existe uma objeção com esse texto.');
  let key = slug(label);
  for (let i = 2; objectionExists(key); i++) key = `${slug(label).slice(0, 36)}_${i}`;
  const { pos } = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS pos FROM objections').get() as { pos: number };
  db.prepare('INSERT INTO objections (key, label, keywords, position) VALUES (?, ?, ?, ?)').run(key, label, keywords, pos);
  res.status(201).json(getObjection(key));
});

app.put('/api/objections/:key', requireRole('supervisor'), (req, res) => {
  const key = String(req.params.key);
  if (!objectionExists(key)) throw new HttpError(404, 'Objeção não encontrada.');
  const label = str(req.body?.label, 'objeção', 80);
  const keywords = str(req.body?.keywords, 'palavras-chave', 300, false);
  db.prepare('UPDATE objections SET label = ?, keywords = ? WHERE key = ?').run(label, keywords, key);
  res.json(getObjection(key));
});

/** Excluir a objeção não apaga scripts: eles só ficam sem objeção. */
app.delete('/api/objections/:key', requireRole('supervisor'), (req, res) => {
  const key = String(req.params.key);
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE scripts SET objection = NULL WHERE objection = ?').run(key);
    db.prepare('DELETE FROM objections WHERE key = ?').run(key);
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
  res.status(204).end();
});

/* ── Configurações gerais ──────────────────────────── */
app.put('/api/settings', requireRole('admin'), (req, res) => {
  setSetting('company_name', str(req.body?.companyName, 'nome da empresa', 80, false));
  res.json({ companyName: getSetting('company_name') });
});

/* ── Usuários ──────────────────────────────────────── */
app.get('/api/users', requireRole('admin'), (_req, res) => {
  res.json((db.prepare('SELECT * FROM users ORDER BY active DESC, name').all() as unknown as UserRow[]).map(publicUser));
});

app.post('/api/users', requireRole('admin'), (req, res) => {
  const name = str(req.body?.name, 'nome', 80);
  const mail = email(req.body?.email);
  const role = isRole(req.body?.role) ? req.body.role : 'agent';
  const pass = validPassword(req.body?.password);
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(mail)) throw new HttpError(409, 'Já existe um usuário com esse e-mail.');
  const color = SEGMENT_COLORS[Math.floor(Math.random() * SEGMENT_COLORS.length)];
  const { lastInsertRowid } = db
    .prepare('INSERT INTO users (name, email, password_hash, role, color) VALUES (?, ?, ?, ?, ?)')
    .run(name, mail, hashPassword(pass), role, color);
  res.status(201).json(publicUser(getUser(Number(lastInsertRowid))!));
});

app.put('/api/users/:id', requireRole('admin'), (req, res) => {
  const id = idParam(req);
  const u = getUser(id);
  if (!u) throw new HttpError(404, 'Usuário não encontrado.');
  const name = str(req.body?.name, 'nome', 80);
  const mail = email(req.body?.email);
  const role = isRole(req.body?.role) ? req.body.role : u.role;
  const active = req.body?.active === undefined ? !!u.active : !!req.body.active;
  if (db.prepare('SELECT 1 FROM users WHERE email = ? AND id <> ?').get(mail, id)) throw new HttpError(409, 'Já existe um usuário com esse e-mail.');
  const losesAdmin = u.role === 'admin' && !!u.active && (role !== 'admin' || !active);
  if (losesAdmin && adminCount() <= 1) throw new HttpError(400, 'O ScriptMaster precisa de pelo menos um administrador ativo.');
  if (id === req.user!.id && !active) throw new HttpError(400, 'Você não pode desativar o seu próprio usuário.');
  db.prepare('UPDATE users SET name = ?, email = ?, role = ?, active = ? WHERE id = ?').run(name, mail, role, active ? 1 : 0, id);
  if (req.body?.password) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(validPassword(req.body.password)), id);
    dropSessions(id, id === req.user!.id ? req : undefined);
  }
  if (!active) dropSessions(id);
  res.json(publicUser(getUser(id)!));
});

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Rota não encontrada.')));

// Frontend montado (produção): arquivos estáticos e fallback para o index.html.
if (fs.existsSync(WEB_DIST)) {
  app.use(express.static(WEB_DIST, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(WEB_DIST, 'index.html')));
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'JSON inválido.' });
  console.error('[scriptmaster]', err);
  res.status(500).json({ error: 'Erro interno.' });
});

app.listen(PORT, () => console.log(`[scriptmaster] ouvindo em http://localhost:${PORT}`));
