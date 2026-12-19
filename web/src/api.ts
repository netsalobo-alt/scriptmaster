import type { AppData, Objection, Script, ScriptDraft, Segment, User } from './types';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Chamado quando a sessão expira no meio do uso: a tela volta para o login. */
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn: () => void) => (onUnauthorized = fn);

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/api/auth/')) onUnauthorized();
    throw new ApiError(res.status, data?.error || `Falha na requisição (${res.status}).`);
  }
  return data as T;
}

export interface AuthState {
  setupNeeded: boolean;
  user: User | null;
  company: string;
}

export const api = {
  authState: () => call<AuthState>('GET', '/api/auth/state'),
  setup: (b: { name: string; email: string; password: string; company: string }) => call<{ user: User }>('POST', '/api/auth/setup', b),
  login: (email: string, password: string) => call<{ user: User }>('POST', '/api/auth/login', { email, password }),
  logout: () => call<void>('POST', '/api/auth/logout'),
  updateMe: (b: { name: string; color: string }) => call<User>('PUT', '/api/me', b),
  changePassword: (current: string, next: string) => call<void>('PUT', '/api/me/password', { current, next }),

  load: () => call<AppData>('GET', '/api/data'),
  saveScript: (d: ScriptDraft) => (d.id ? call<Script>('PUT', `/api/scripts/${d.id}`, d) : call<Script>('POST', '/api/scripts', d)),
  deleteScript: (id: number) => call<void>('DELETE', `/api/scripts/${id}`),
  favorite: (id: number, favorite: boolean) => call<Script>('PATCH', `/api/scripts/${id}/favorite`, { favorite }),
  use: (id: number) => call<Script>('POST', `/api/scripts/${id}/use`),

  saveSegment: (s: Partial<Segment>) =>
    s.id ? call<Segment>('PUT', `/api/segments/${s.id}`, s) : call<Segment>('POST', '/api/segments', s),
  deleteSegment: (id: number) => call<void>('DELETE', `/api/segments/${id}`),

  createObjection: (b: { label: string; keywords: string }) => call<Objection>('POST', '/api/objections', b),
  updateObjection: (key: string, b: { label: string; keywords: string }) => call<Objection>('PUT', `/api/objections/${encodeURIComponent(key)}`, b),
  deleteObjection: (key: string) => call<void>('DELETE', `/api/objections/${encodeURIComponent(key)}`),

  saveSettings: (b: { companyName: string }) => call<{ companyName: string }>('PUT', '/api/settings', b),
  users: () => call<User[]>('GET', '/api/users'),
  saveUser: (u: Partial<User> & { password?: string }) => (u.id ? call<User>('PUT', `/api/users/${u.id}`, u) : call<User>('POST', '/api/users', u)),
};
