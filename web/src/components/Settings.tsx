import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../icons';
import { copyText } from '../rich';
import type { Catalog, Objection, Role, Script, SettingsTab, User } from '../types';
import { Avatar } from './Avatar';
import type { ConfirmState } from './Confirm';
import { ObjectionDialog } from './ObjectionDialog';

interface Props {
  tab: SettingsTab;
  me: User;
  catalog: Catalog;
  company: string;
  objections: Objection[];
  scripts: Script[];
  canEdit: boolean;
  isAdmin: boolean;
  onTab: (t: SettingsTab) => void;
  onCompany: (name: string) => void;
  onObjections: (list: Objection[]) => void;
  onObjectionRemoved: (key: string) => void;
  onMe: (u: User) => void;
  confirm: (c: ConfirmState) => void;
  notify: (t: string) => void;
}

export function Settings(p: Props) {
  const tabs: { key: SettingsTab; label: string; icon: string; show: boolean }[] = [
    { key: 'geral', label: 'Geral', icon: 'building', show: true },
    { key: 'usuarios', label: 'Usuários', icon: 'users', show: p.isAdmin },
    { key: 'objecoes', label: 'Objeções', icon: 'bubble', show: true },
    { key: 'variaveis', label: 'Variáveis', icon: 'braces', show: true },
    { key: 'conta', label: 'Minha conta', icon: 'user', show: true },
  ];
  const visible = tabs.filter((t) => t.show);
  const tab = visible.some((t) => t.key === p.tab) ? p.tab : 'geral';

  return (
    <div className="settings">
      <header className="page-head">
        <div>
          <h1>Configurações</h1>
          <p className="muted">Tudo o que vale para a equipe inteira fica aqui.</p>
        </div>
      </header>
      <div className="seg-control settings-tabs" role="tablist">
        {visible.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={tab === t.key ? 'on' : ''} onClick={() => p.onTab(t.key)}>
            <Icon name={t.icon} size={14} /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'geral' && <General {...p} />}
      {tab === 'usuarios' && p.isAdmin && <Users {...p} />}
      {tab === 'objecoes' && <Objections {...p} />}
      {tab === 'variaveis' && <Variables {...p} />}
      {tab === 'conta' && <Account {...p} />}
    </div>
  );
}

/* ── Geral ─────────────────────────────────────────── */
function General(p: Props) {
  const [name, setName] = useState(p.company);
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.saveSettings({ companyName: name });
      p.onCompany(r.companyName);
      p.notify('Configurações salvas');
    } catch (err) {
      p.notify((err as Error).message);
    }
    setBusy(false);
  };
  return (
    <>
      <form className="group" onSubmit={save}>
        <div className="group-title">Empresa</div>
        <div className="group-box">
          <label className="row">
            <span className="row-label">Nome da empresa</span>
            <input className="row-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Norte Telecom" disabled={!p.isAdmin} />
          </label>
        </div>
        <p className="group-foot">
          Entra no lugar de <code>{'{{empresa}}'}</code> nos scripts.
          {!p.isAdmin && ' Só o administrador altera.'}
        </p>
        {p.isAdmin && (
          <div className="group-actions">
            <button className="btn btn-primary" disabled={busy || name === p.company}>
              Salvar
            </button>
          </div>
        )}
      </form>

      <div className="group">
        <div className="group-title">Integração com o OmniNort</div>
        <div className="group-box">
          <div className="row">
            <span className="tile tile-navy">
              <Icon name="link" size={15} />
            </span>
            <div className="row-text">
              <strong>Enviar scripts para o Omni</strong>
              <span className="muted small">Em breve: publicar os scripts como Mensagens rápidas do Omni, com as variáveis já no formato dele.</span>
            </div>
            <span className="badge">Em breve</span>
          </div>
        </div>
      </div>
    </>
  );
}

/* ── Usuários ──────────────────────────────────────── */
type UserDraft = Partial<User> & { password?: string };

function Users(p: Props) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [edit, setEdit] = useState<UserDraft | null>(null);
  const roleLabel = (r: Role) => p.catalog.roles.find((x) => x.key === r)?.label ?? r;

  useEffect(() => {
    api.users().then(setUsers, (e) => p.notify(e.message));
  }, []);

  const saved = (u: User) => {
    setUsers((list) => {
      const l = list ?? [];
      return l.some((x) => x.id === u.id) ? l.map((x) => (x.id === u.id ? u : x)) : [...l, u];
    });
    if (u.id === p.me.id) p.onMe(u);
    setEdit(null);
    p.notify('Usuário salvo');
  };

  return (
    <div className="group">
      <div className="group-title with-action">
        Equipe
        <button className="btn btn-soft sm" onClick={() => setEdit({ role: 'agent', active: true })}>
          <Icon name="plus" size={14} /> Novo usuário
        </button>
      </div>
      <div className="group-box">
        {!users && <div className="row muted">Carregando…</div>}
        {users?.map((u) => (
          <button key={u.id} className={`row clickable${u.active ? '' : ' inactive'}`} onClick={() => setEdit(u)}>
            <Avatar name={u.name} color={u.color} size={34} />
            <div className="row-text">
              <strong>
                {u.name}
                {u.id === p.me.id && <span className="muted"> (você)</span>}
              </strong>
              <span className="muted small">{u.email}</span>
            </div>
            {!u.active && <span className="badge">Desativado</span>}
            <span className={`badge role-${u.role}`}>{roleLabel(u.role)}</span>
            <Icon name="chevron" size={16} className="row-chevron" />
          </button>
        ))}
      </div>
      <p className="group-foot">Cada pessoa entra com o próprio e-mail e senha. Favoritos são de cada usuário.</p>
      {edit && <UserDialog initial={edit} me={p.me} catalog={p.catalog} onSaved={saved} onClose={() => setEdit(null)} />}
    </div>
  );
}

function UserDialog({ initial, me, catalog, onSaved, onClose }: { initial: UserDraft; me: User; catalog: Catalog; onSaved: (u: User) => void; onClose: () => void }) {
  const [u, setU] = useState<UserDraft>({ name: '', email: '', password: '', ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isNew = !u.id;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...u };
      if (!body.password) delete body.password;
      onSaved(await api.saveUser(body));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Usuário">
        <header className="modal-head">
          <button type="button" className="btn btn-plain" onClick={onClose}>
            Cancelar
          </button>
          <h2>{isNew ? 'Novo usuário' : 'Editar usuário'}</h2>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Salvar
          </button>
        </header>
        <div className="modal-body">
          {error && <div className="alert">{error}</div>}
          <label className="field">
            <span>Nome</span>
            <input autoFocus value={u.name} onChange={(e) => setU({ ...u, name: e.target.value })} required />
          </label>
          <label className="field">
            <span>E-mail</span>
            <input type="email" autoComplete="off" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} required />
          </label>
          <label className="field">
            <span>{isNew ? 'Senha inicial' : 'Nova senha'}</span>
            <input
              type="password"
              autoComplete="new-password"
              value={u.password}
              onChange={(e) => setU({ ...u, password: e.target.value })}
              placeholder={isNew ? 'Mínimo 8 caracteres' : 'Deixe vazio para manter a atual'}
              required={isNew}
              minLength={8}
            />
          </label>
          <div className="field">
            <span>Perfil</span>
            <div className="radio-list">
              {catalog.roles.map((r) => (
                <label key={r.key} className={`radio-row${u.role === r.key ? ' on' : ''}`}>
                  <input type="radio" name="role" checked={u.role === r.key} onChange={() => setU({ ...u, role: r.key })} />
                  <div>
                    <strong>{r.label}</strong>
                    <span className="muted small">{r.description}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
          {!isNew && u.id !== me.id && (
            <label className="toggle-row">
              <span>
                <strong>Acesso ativo</strong>
                <span className="muted small">Desativado, o usuário sai na hora e não consegue entrar.</span>
              </span>
              <input type="checkbox" className="switch" checked={!!u.active} onChange={(e) => setU({ ...u, active: e.target.checked })} />
            </label>
          )}
        </div>
      </form>
    </div>
  );
}

/* ── Objeções ──────────────────────────────────────── */
function Objections(p: Props) {
  const [dialog, setDialog] = useState<Objection | 'new' | null>(null);
  const used = (key: string) => p.scripts.filter((s) => s.objection === key).length;

  const saved = (o: Objection) => {
    p.onObjections(p.objections.some((x) => x.key === o.key) ? p.objections.map((x) => (x.key === o.key ? o : x)) : [...p.objections, o]);
    setDialog(null);
    p.notify('Objeção salva');
  };

  const remove = (o: Objection) => {
    const n = used(o.key);
    p.confirm({
      title: `Excluir “${o.label}”?`,
      message: n ? `${n} ${n === 1 ? 'script fica' : 'scripts ficam'} sem objeção. Os scripts não são apagados.` : 'Nenhum script usa esta objeção.',
      action: 'Excluir',
      onConfirm: async () => {
        try {
          await api.deleteObjection(o.key);
          p.onObjectionRemoved(o.key);
          p.notify('Objeção excluída');
        } catch (e) {
          p.notify((e as Error).message);
        }
      },
    });
  };

  return (
    <div className="group">
      <div className="group-title with-action">
        Quando o cliente diz
        {p.canEdit && (
          <button className="btn btn-soft sm" onClick={() => setDialog('new')}>
            <Icon name="plus" size={14} /> Nova objeção
          </button>
        )}
      </div>
      <div className="group-box">
        {p.objections.map((o) => (
          <div key={o.key} className="row">
            <div className="row-text">
              <strong>“{o.label}”</strong>
              {o.keywords && <span className="muted small">{o.keywords}</span>}
            </div>
            <span className="row-count">
              {used(o.key)} {used(o.key) === 1 ? 'script' : 'scripts'}
            </span>
            {p.canEdit && (
              <span className="row-tools">
                <button className="icon-btn" title="Editar" aria-label={`Editar ${o.label}`} onClick={() => setDialog(o)}>
                  <Icon name="pencil" size={15} />
                </button>
                <button className="icon-btn danger" title="Excluir" aria-label={`Excluir ${o.label}`} onClick={() => remove(o)}>
                  <Icon name="trash" size={15} />
                </button>
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="group-foot">As objeções viram filtros na tela principal e ajudam a busca. Também dá para criar uma direto no editor de script.</p>
      {dialog && <ObjectionDialog initial={dialog === 'new' ? undefined : dialog} onSaved={saved} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* ── Variáveis ─────────────────────────────────────── */
function Variables(p: Props) {
  const groups = p.catalog.variables.reduce<Record<string, typeof p.catalog.variables>>((acc, v) => {
    (acc[v.group] ||= []).push(v);
    return acc;
  }, {});
  return (
    <>
      <p className="settings-intro">
        São as mesmas variáveis do <strong>OmniNort</strong>. Escritas assim no script, o Omni troca pelos dados da conversa e do{' '}
        <strong>IXC</strong> na hora do envio. As marcadas como <em>automática</em> o ScriptMaster já preenche ao copiar. Qualquer outra,
        como <code>{'{{valor}}'}</code>, vira um campo livre para o atendente preencher.
      </p>
      {Object.entries(groups).map(([g, list]) => (
        <div key={g} className="group">
          <div className="group-title">{g === 'ScriptMaster' ? 'ScriptMaster' : `Omni · ${g}`}</div>
          <div className="group-box">
            {list.map((v) => (
              <div key={v.key} className="row">
                <button
                  className="var-code"
                  title="Copiar variável"
                  onClick={() => {
                    copyText(`{{${v.key}}}`);
                    p.notify('Variável copiada');
                  }}
                >
                  {`{{${v.key}}}`}
                </button>
                <div className="row-text">
                  <strong>{v.label}</strong>
                  <span className="muted small">Ex.: {v.key === 'empresa' ? p.company || v.example : v.example}</span>
                </div>
                {v.auto && <span className="badge green">Automática</span>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/* ── Minha conta ───────────────────────────────────── */
function Account(p: Props) {
  const [name, setName] = useState(p.me.name);
  const [color, setColor] = useState(p.me.color);
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      p.onMe(await api.updateMe({ name, color }));
      p.notify('Perfil salvo');
    } catch (err) {
      p.notify((err as Error).message);
    }
    setBusy(false);
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.next !== pw.again) return p.notify('As senhas novas não conferem');
    setBusy(true);
    try {
      await api.changePassword(pw.current, pw.next);
      setPw({ current: '', next: '', again: '' });
      p.notify('Senha trocada. Os outros aparelhos saíram.');
    } catch (err) {
      p.notify((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <>
      <form className="group" onSubmit={saveProfile}>
        <div className="group-title">Perfil</div>
        <div className="group-box">
          <div className="row profile-row">
            <Avatar name={name || p.me.name} color={color} size={52} />
            <div className="row-text">
              <strong>{p.me.email}</strong>
              <span className="muted small">{p.catalog.roles.find((r) => r.key === p.me.role)?.label}</span>
            </div>
          </div>
          <label className="row">
            <span className="row-label">Nome</span>
            <input className="row-input" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <div className="row">
            <span className="row-label">Cor</span>
            <div className="swatches">
              {p.catalog.colors.map((c) => (
                <button type="button" key={c} aria-label={c} className={`swatch tile-${c}${color === c ? ' on' : ''}`} onClick={() => setColor(c)} />
              ))}
            </div>
          </div>
        </div>
        <p className="group-foot">
          Seu primeiro nome entra em <code>{'{{atendente}}'}</code> e o nome completo em <code>{'{{atendente.nome_completo}}'}</code>.
        </p>
        <div className="group-actions">
          <button className="btn btn-primary" disabled={busy || (name === p.me.name && color === p.me.color)}>
            Salvar
          </button>
        </div>
      </form>

      <form className="group" onSubmit={savePassword}>
        <div className="group-title">Senha</div>
        <div className="group-box">
          <label className="row">
            <span className="row-label">Atual</span>
            <input className="row-input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          </label>
          <label className="row">
            <span className="row-label">Nova</span>
            <input
              className="row-input"
              type="password"
              autoComplete="new-password"
              minLength={8}
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
              placeholder="Mínimo 8 caracteres"
              required
            />
          </label>
          <label className="row">
            <span className="row-label">Repetir</span>
            <input className="row-input" type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required />
          </label>
        </div>
        <div className="group-actions">
          <button className="btn btn-soft" disabled={busy}>
            <Icon name="lock" size={14} /> Trocar senha
          </button>
        </div>
      </form>
    </>
  );
}
