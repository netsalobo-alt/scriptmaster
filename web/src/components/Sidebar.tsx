import { useEffect, useRef, useState } from 'react';
import { Icon } from '../icons';
import type { Script, Segment, User, View } from '../types';
import { Avatar } from './Avatar';
import logo from '../logo.svg';

export type Theme = 'light' | 'dark' | 'auto';

interface Props {
  segments: Segment[];
  scripts: Script[];
  view: View;
  open: boolean;
  theme: Theme;
  me: User;
  roleLabel: string;
  canEdit: boolean;
  onTheme: (t: Theme) => void;
  onView: (v: View) => void;
  onNewSegment: () => void;
  onEditSegment: (s: Segment) => void;
  onLogout: () => void;
  onClose: () => void;
}

const same = (a: View, b: View) =>
  a.kind === b.kind && (a.kind !== 'segment' || (b.kind === 'segment' && a.id === b.id));

export function Sidebar(p: Props) {
  const { segments, scripts, view } = p;
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const count = (id: number) => scripts.filter((s) => s.segmentId === id).length;
  const favs = scripts.filter((s) => s.favorite).length;
  const used = scripts.filter((s) => s.uses > 0).length;

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  const Item = ({ v, icon, label, n, color }: { v: View; icon: string; label: string; n?: number; color: string }) => (
    <button className={`nav-item${same(view, v) ? ' active' : ''}`} onClick={() => p.onView(v)}>
      <span className={`tile tile-${color}`}>
        <Icon name={icon} size={15} filled={icon === 'star'} />
      </span>
      <span className="nav-label">{label}</span>
      {n !== undefined && <span className="nav-count">{n}</span>}
    </button>
  );

  return (
    <>
      <div className={`scrim${p.open ? ' show' : ''}`} onClick={p.onClose} />
      <aside className={`sidebar${p.open ? ' open' : ''}`}>
        <div className="brand">
          <img src={logo} alt="" width={30} height={30} />
          <div>
            <div className="brand-name">ScriptMaster</div>
            <div className="brand-sub">Scripts de atendimento</div>
          </div>
        </div>

        <nav className="nav">
          <div className="nav-section">Biblioteca</div>
          <Item v={{ kind: 'all' }} icon="grid" label="Todos os scripts" n={scripts.length} color="gray" />
          <Item v={{ kind: 'favorites' }} icon="star" label="Favoritos" n={favs} color="yellow" />
          <Item v={{ kind: 'top' }} icon="flame" label="Mais usados" n={used} color="orange" />

          <div className="nav-section with-action">
            Segmentos
            {p.canEdit && (
              <button className="icon-btn tiny" title="Novo segmento" aria-label="Novo segmento" onClick={p.onNewSegment}>
                <Icon name="plus" size={14} />
              </button>
            )}
          </div>
          {segments.map((s) => (
            <div key={s.id} className="nav-row">
              <Item v={{ kind: 'segment', id: s.id }} icon={s.icon} label={s.name} n={count(s.id)} color={s.color} />
              {p.canEdit && (
                <button className="nav-edit" title="Editar segmento" aria-label={`Editar ${s.name}`} onClick={() => p.onEditSegment(s)}>
                  <Icon name="more" size={16} />
                </button>
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <button className={`nav-item${view.kind === 'settings' ? ' active' : ''}`} onClick={() => p.onView({ kind: 'settings', tab: 'geral' })}>
            <span className="tile tile-gray">
              <Icon name="gear" size={15} />
            </span>
            <span className="nav-label">Configurações</span>
          </button>

          <div className="me-wrap" ref={menuRef}>
            {menu && (
              <div className="menu" role="menu">
                <div className="menu-head">
                  <Avatar name={p.me.name} color={p.me.color} size={38} />
                  <div className="menu-id">
                    <strong>{p.me.name}</strong>
                    <span>{p.me.email}</span>
                  </div>
                </div>
                <div className="menu-row">
                  <span>Aparência</span>
                  <div className="seg-control small" role="radiogroup" aria-label="Aparência">
                    {(
                      [
                        ['light', 'sun', 'Claro'],
                        ['dark', 'moon', 'Escuro'],
                        ['auto', 'monitor', 'Automático'],
                      ] as const
                    ).map(([k, icon, label]) => (
                      <button key={k} role="radio" aria-checked={p.theme === k} title={label} className={p.theme === k ? 'on' : ''} onClick={() => p.onTheme(k)}>
                        <Icon name={icon} size={14} />
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  className="menu-item"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    p.onView({ kind: 'settings', tab: 'conta' });
                  }}
                >
                  <Icon name="user" size={16} /> Minha conta
                </button>
                <button className="menu-item danger" role="menuitem" onClick={p.onLogout}>
                  <Icon name="logout" size={16} /> Sair
                </button>
              </div>
            )}
            <button className={`me${menu ? ' open' : ''}`} onClick={() => setMenu((m) => !m)} aria-haspopup="menu" aria-expanded={menu}>
              <Avatar name={p.me.name} color={p.me.color} size={32} />
              <span className="me-text">
                <strong>{p.me.name}</strong>
                <span>{p.roleLabel}</span>
              </span>
              <Icon name="more" size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
