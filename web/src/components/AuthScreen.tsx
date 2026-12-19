import { useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import type { User } from '../types';
import logo from '../logo.svg';

/** Entrada: login, ou a criação do primeiro administrador quando o banco ainda não tem usuários. */
export function AuthScreen({ setup, company, onDone }: { setup: boolean; company: string; onDone: (u: User) => void }) {
  const [f, setF] = useState({ name: '', email: '', password: '', company: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = setup ? await api.setup(f) : await api.login(f.email, f.password);
      onDone(r.user);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit}>
        <img src={logo} alt="" width={64} height={64} className="auth-logo" />
        <h1>{setup ? 'Bem-vindo ao ScriptMaster' : 'Entrar no ScriptMaster'}</h1>
        <p className="muted">
          {setup
            ? 'Crie o usuário administrador. Depois você convida a equipe em Configurações.'
            : company
              ? `Scripts de atendimento da ${company}`
              : 'Scripts de atendimento da sua equipe'}
        </p>

        {error && <div className="alert">{error}</div>}

        <div className="auth-fields">
          {setup && (
            <>
              <input placeholder="Seu nome" autoComplete="name" value={f.name} onChange={set('name')} required autoFocus />
              <input placeholder="Nome da empresa" autoComplete="organization" value={f.company} onChange={set('company')} />
            </>
          )}
          <input
            type="email"
            placeholder="E-mail"
            autoComplete="username"
            value={f.email}
            onChange={set('email')}
            required
            autoFocus={!setup}
          />
          <input
            type="password"
            placeholder={setup ? 'Senha (mínimo 8 caracteres)' : 'Senha'}
            autoComplete={setup ? 'new-password' : 'current-password'}
            value={f.password}
            onChange={set('password')}
            required
            minLength={setup ? 8 : undefined}
          />
        </div>

        <button className="btn btn-primary lg full" disabled={busy}>
          {busy ? 'Aguarde…' : setup ? 'Criar e entrar' : 'Entrar'}
          {!busy && <Icon name="chevron" size={16} />}
        </button>
        {!setup && <p className="auth-hint muted small">Esqueceu a senha? Peça ao administrador para trocar em Configurações › Usuários.</p>}
      </form>
    </div>
  );
}
