import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db, type UserRow } from './db.js';
import type { Role } from './catalog.js';

const COOKIE = 'sm_session';
const SESSION_DAYS = 30;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: UserRow;
    }
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Senha com scrypt e sal próprio: scrypt$sal$hash. */
export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('base64url');
  const hash = crypto.scryptSync(password, salt, 64).toString('base64url');
  return `scrypt$${salt}$${hash}`;
}
export function checkPassword(password: string, stored: string) {
  const [kind, salt, hash] = stored.split('$');
  if (kind !== 'scrypt' || !salt || !hash) return false;
  const a = crypto.scryptSync(password, salt, 64);
  const b = Buffer.from(hash, 'base64url');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export function validPassword(p: unknown): string {
  if (typeof p !== 'string' || p.length < 8) throw new HttpError(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (p.length > 200) throw new HttpError(400, 'Senha longa demais.');
  return p;
}

const sha = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

function readCookie(req: Request, name: string) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return '';
}

/** Abre a sessão: o navegador guarda só um token aleatório; o banco guarda o hash dele. */
export function startSession(req: Request, res: Response, userId: number) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(sha(token), userId, expires.toISOString());
  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(userId);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(new Date().toISOString());
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, expires, path: '/' });
}

export function endSession(req: Request, res: Response) {
  const token = readCookie(req, COOKIE);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
  res.clearCookie(COOKIE, { path: '/' });
}

/** Encerra as sessões de um usuário (desativado ou com senha trocada pelo administrador). */
export function dropSessions(userId: number, keepReq?: Request) {
  const keep = keepReq ? sha(readCookie(keepReq, COOKIE)) : '';
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(userId, keep);
}

export function loadUser(req: Request, _res: Response, next: NextFunction) {
  const token = readCookie(req, COOKIE);
  if (token) {
    const u = db
      .prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1')
      .get(sha(token), new Date().toISOString()) as UserRow | undefined;
    if (u) req.user = u;
  }
  next();
}

const RANK: Record<Role, number> = { agent: 0, supervisor: 1, admin: 2 };

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Entre com seu usuário para continuar.'));
  next();
}
export const requireRole = (role: Role) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new HttpError(401, 'Entre com seu usuário para continuar.'));
  if (RANK[req.user.role] < RANK[role]) return next(new HttpError(403, 'Seu perfil não tem permissão para isso.'));
  next();
};

/** Limite simples de tentativas de login por IP: 10 erros a cada 15 minutos. */
const attempts = new Map<string, { n: number; until: number }>();
export function loginGuard(req: Request) {
  const ip = req.ip ?? 'x';
  const a = attempts.get(ip);
  if (a && a.until > Date.now() && a.n >= 10) throw new HttpError(429, 'Muitas tentativas. Espere alguns minutos e tente de novo.');
  return {
    fail() {
      const cur = attempts.get(ip);
      if (!cur || cur.until < Date.now()) attempts.set(ip, { n: 1, until: Date.now() + 15 * 60_000 });
      else cur.n++;
    },
    ok() {
      attempts.delete(ip);
    },
  };
}

export const publicUser = (u: UserRow) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  active: !!u.active,
  color: u.color,
  createdAt: u.created_at,
  lastLoginAt: u.last_login_at,
});
