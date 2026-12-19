import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SEED } from './seed.js';
import { NORTECHIP_SCRIPTS, OLD_MOBILE_TITLES } from './nortechip.js';
import { SEED_OBJECTIONS } from './catalog.js';

const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'scriptmaster.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS segments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'star',
    color TEXT NOT NULL DEFAULT 'navy',
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS scripts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    segment_id INTEGER NOT NULL REFERENCES segments(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    objection TEXT,
    pain TEXT NOT NULL DEFAULT '',
    trigger TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    tags TEXT NOT NULL DEFAULT '[]',
    favorite INTEGER NOT NULL DEFAULT 0,
    uses INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS scripts_segment ON scripts(segment_id);

  CREATE TABLE IF NOT EXISTS objections (
    key TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    keywords TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('admin','supervisor','agent')),
    active INTEGER NOT NULL DEFAULT 1,
    color TEXT NOT NULL DEFAULT 'navy',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_login_at TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    script_id INTEGER NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, script_id)
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

/** Colunas que entraram depois da primeira versão. */
function addColumn(table: string, column: string, ddl: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
}
addColumn('scripts', 'created_by', 'created_by INTEGER REFERENCES users(id) ON DELETE SET NULL');
addColumn('scripts', 'updated_by', 'updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL');

export interface SegmentRow {
  id: number;
  name: string;
  icon: string;
  color: string;
  position: number;
}
export interface ScriptRow {
  id: number;
  segment_id: number;
  title: string;
  category: string;
  objection: string | null;
  pain: string;
  trigger: string;
  body: string;
  tags: string;
  uses: number;
  created_at: string;
  updated_at: string;
  created_by: number | null;
  updated_by: number | null;
}
export interface UserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'supervisor' | 'agent';
  active: number;
  color: string;
  created_at: string;
  last_login_at: string | null;
}

export function getSetting(key: string, fallback = '') {
  const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return r ? r.value : fallback;
}
export function setSetting(key: string, value: string) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
}

function tx(fn: () => void) {
  db.exec('BEGIN');
  try {
    fn();
    db.exec('COMMIT');
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

/** Banco novo: carrega a biblioteca inicial numa transação só. */
function seed() {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM segments').get() as { n: number };
  if (n > 0) return;
  const insSeg = db.prepare('INSERT INTO segments (name, icon, color, position) VALUES (?, ?, ?, ?)');
  const insScript = db.prepare(
    'INSERT INTO scripts (segment_id, title, category, objection, pain, trigger, body, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  tx(() => {
    SEED.forEach((s, i) => {
      const { lastInsertRowid } = insSeg.run(s.name, s.icon, s.color, i);
      for (const sc of s.scripts) {
        insScript.run(lastInsertRowid, sc.title, sc.category, sc.objection ?? null, sc.pain, sc.trigger, sc.body, JSON.stringify(sc.tags ?? []));
      }
    });
    setSetting('migration.omni_vars', '1');
    setSetting('migration.nortechip', '1');
  });
  console.log('[scriptmaster] biblioteca inicial carregada');
}

function seedObjections() {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM objections').get() as { n: number };
  if (n > 0) return;
  setSetting('migration.mobile_objections', '1');
  const ins = db.prepare('INSERT INTO objections (key, label, keywords, position) VALUES (?, ?, ?, ?)');
  tx(() => SEED_OBJECTIONS.forEach((o, i) => ins.run(o.key, o.label, o.keywords, i)));
}

/**
 * Bancos da primeira versão usavam {{nome}}, {{plano}}…; agora os scripts usam as variáveis do Omni,
 * que ele mesmo preenche com os dados da conversa e do IXC. Roda uma vez só.
 */
function migrateOmniVars() {
  if (getSetting('migration.omni_vars')) return;
  const rows = db.prepare('SELECT id, segment_id, body FROM scripts').all() as { id: number; segment_id: number; body: string }[];
  const telecom = new Set(
    (db.prepare("SELECT id FROM segments WHERE name IN ('Provedor de Internet', 'Telefonia Móvel')").all() as { id: number }[]).map((r) => r.id),
  );
  const upd = db.prepare('UPDATE scripts SET body = ? WHERE id = ?');
  tx(() => {
    for (const r of rows) {
      let b = r.body
        .replace('Olá, {{nome}}! Aqui é {{atendente}}', '{{saudacao}}, {{nome}}! Aqui é {{atendente}}')
        .replaceAll('{{nome}}', '{{contato.nome}}')
        .replaceAll('desde {{data}}', 'desde {{cliente_desde}}')
        .replaceAll('{{data}}', '{{prazo}}');
      if (telecom.has(r.segment_id)) b = b.replaceAll('{{vencimento}}', '{{cliente.vencimento}}').replaceAll('{{plano}}', '{{cliente.plano}}');
      if (b !== r.body) upd.run(b, r.id);
    }
    setSetting('migration.omni_vars', '1');
  });
}

/** Objeções de telefonia (cobertura, desconto, instalação) em bancos que já existiam. Não duplica rótulos. */
function migrateMobileObjections() {
  if (getSetting('migration.mobile_objections')) return;
  const keys = ['cobertura', 'desconto', 'instalacao'];
  const { max } = db.prepare('SELECT COALESCE(MAX(position), -1) AS max FROM objections').get() as { max: number };
  const ins = db.prepare(
    `INSERT INTO objections (key, label, keywords, position) SELECT ?, ?, ?, ?
     WHERE NOT EXISTS (SELECT 1 FROM objections WHERE key = ? OR label = ? COLLATE NOCASE)`,
  );
  tx(() => {
    SEED_OBJECTIONS.filter((o) => keys.includes(o.key)).forEach((o, i) => ins.run(o.key, o.label, o.keywords, max + 1 + i, o.key, o.label));
    setSetting('migration.mobile_objections', '1');
  });
}

/**
 * Scripts do NorteChip 5G no segmento Telefonia Móvel (criado se não existir). Os scripts genéricos da primeira
 * versão saem só se ninguém os editou; os do NorteChip entram sem repetir títulos. Roda uma vez só.
 */
function migrateNorteChip() {
  if (getSetting('migration.nortechip')) return;
  tx(() => {
    let seg = db.prepare("SELECT id FROM segments WHERE name = 'Telefonia Móvel'").get() as { id: number } | undefined;
    if (!seg) {
      const { max } = db.prepare('SELECT COALESCE(MAX(position), -1) AS max FROM segments').get() as { max: number };
      const r = db.prepare("INSERT INTO segments (name, icon, color, position) VALUES ('Telefonia Móvel', 'phone', 'green', ?)").run(max + 1);
      seg = { id: Number(r.lastInsertRowid) };
    }
    const del = db.prepare('DELETE FROM scripts WHERE segment_id = ? AND title = ? AND updated_by IS NULL AND created_by IS NULL');
    for (const t of OLD_MOBILE_TITLES) del.run(seg.id, t);
    const has = db.prepare('SELECT 1 FROM scripts WHERE segment_id = ? AND title = ?');
    const objectionOk = db.prepare('SELECT 1 FROM objections WHERE key = ?');
    const ins = db.prepare(
      'INSERT INTO scripts (segment_id, title, category, objection, pain, trigger, body, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    let added = 0;
    for (const sc of NORTECHIP_SCRIPTS) {
      if (has.get(seg.id, sc.title)) continue;
      const objection = sc.objection && objectionOk.get(sc.objection) ? sc.objection : null;
      ins.run(seg.id, sc.title, sc.category, objection, sc.pain, sc.trigger, sc.body, JSON.stringify(sc.tags ?? []));
      added++;
    }
    setSetting('migration.nortechip', '1');
    console.log(`[scriptmaster] NorteChip: ${added} scripts em Telefonia Móvel`);
  });
}

seed();
seedObjections();
migrateOmniVars();
migrateMobileObjections();
migrateNorteChip();
