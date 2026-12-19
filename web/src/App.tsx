import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, setUnauthorizedHandler, type AuthState } from './api';
import { Icon } from './icons';
import { autoValues, copyText, extractVars, fillVars, setVariables, varInfo } from './rich';
import { buildIndex, queryTokens, score } from './search';
import type { AppData, Script, ScriptDraft, Segment, User, View } from './types';
import { Sidebar, type Theme } from './components/Sidebar';
import { ScriptCard } from './components/ScriptCard';
import { ScriptSheet } from './components/ScriptSheet';
import { ScriptEditor } from './components/ScriptEditor';
import { SegmentEditor } from './components/SegmentEditor';
import { Settings } from './components/Settings';
import { AuthScreen } from './components/AuthScreen';
import { Confirm, type ConfirmState } from './components/Confirm';

const SUGGESTIONS = ['cancelamento', 'venda', 'follow-up', 'negociação', 'está caro', 'concorrente'];

function stored<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
const save = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* navegador sem armazenamento */
  }
};

/** Tema claro/escuro (ou o do aparelho), como no Omni. Vale também para a tela de login. */
function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => stored('sm-theme', 'auto'));
  useEffect(() => {
    save('sm-theme', theme);
    const media = matchMedia('(prefers-color-scheme: dark)');
    const paint = () => {
      const dark = theme === 'dark' || (theme === 'auto' && media.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f171d' : '#f5f6f8');
    };
    paint();
    media.addEventListener('change', paint);
    return () => media.removeEventListener('change', paint);
  }, [theme]);
  return [theme, setTheme] as const;
}

/** Porta de entrada: sem sessão mostra o login (ou a criação do primeiro administrador). */
export function App() {
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [error, setError] = useState('');
  const [theme, setTheme] = useTheme();

  const refresh = useCallback(() => api.authState().then(setAuth, (e) => setError(e.message)), []);
  useEffect(() => {
    refresh();
    setUnauthorizedHandler(() => setAuth((a) => (a ? { ...a, user: null } : a)));
  }, [refresh]);

  if (error)
    return (
      <div className="center-state">
        <h2>Não foi possível conectar</h2>
        <p className="muted">{error}</p>
        <button className="btn btn-primary" onClick={() => location.reload()}>
          Tentar de novo
        </button>
      </div>
    );
  if (!auth) return <div className="center-state"><div className="spinner" /></div>;
  if (!auth.user) return <AuthScreen setup={auth.setupNeeded} company={auth.company} onDone={(user) => setAuth({ ...auth, setupNeeded: false, user })} />;

  return (
    <Library
      key={auth.user.id}
      theme={theme}
      onTheme={setTheme}
      onLogout={async () => {
        await api.logout().catch(() => {});
        setAuth({ ...auth, user: null });
      }}
    />
  );
}

function Library({ theme, onTheme, onLogout }: { theme: Theme; onTheme: (t: Theme) => void; onLogout: () => void }) {
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [view, setView] = useState<View>(() => stored('sm-view', { kind: 'all' }));
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [objection, setObjection] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [focusVars, setFocusVars] = useState(false);
  const [editor, setEditor] = useState<ScriptDraft | null>(null);
  const [segEditor, setSegEditor] = useState<Partial<Segment> | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.load().then(
      (d) => {
        setVariables(d.catalog.variables);
        setData(d);
      },
      (e) => setLoadError(e.message),
    );
  }, []);

  // Saudação, data e hora acompanham o relógio.
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => save('sm-view', view), [view]);

  const notify = useCallback((text: string) => setToast({ text, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const catalog = data?.catalog;
  const segments = data?.segments ?? [];
  const scripts = data?.scripts ?? [];
  const objections = data?.objections ?? [];
  const me = data?.me;
  const company = data?.settings.companyName ?? '';
  const canEdit = me?.role === 'admin' || me?.role === 'supervisor';
  const isAdmin = me?.role === 'admin';

  const segById = useMemo(() => new Map(segments.map((s) => [s.id, s])), [segments]);
  const catLabel = useMemo(() => new Map(catalog?.categories.map((c) => [c.key, c.label])), [catalog]);
  const objLabel = useMemo(() => new Map(objections.map((o) => [o.key, o.label])), [objections]);
  const catOrder = useMemo(() => new Map(catalog?.categories.map((c, i) => [c.key, i])), [catalog]);
  const index = useMemo(
    () => (catalog ? buildIndex(scripts, segments, catalog.categories, objections) : new Map()),
    [scripts, segments, catalog, objections],
  );
  const auto = useMemo(() => (me ? autoValues(me, company, new Date(clock)) : {}), [me, company, clock]);

  // Segmento apagado ou objeção excluída: volta para um estado válido.
  useEffect(() => {
    if (data && view.kind === 'segment' && !segById.has(view.id)) setView({ kind: 'all' });
  }, [data, view, segById]);
  useEffect(() => {
    if (objection && !objLabel.has(objection)) setObjection(null);
  }, [objection, objLabel]);

  const tokens = useMemo(() => queryTokens(query), [query]);

  const { list, catCounts, objCounts, total } = useMemo(() => {
    const inView = scripts.filter((s) =>
      view.kind === 'favorites' ? s.favorite : view.kind === 'top' ? s.uses > 0 : view.kind === 'segment' ? s.segmentId === view.id : true,
    );
    const scored = inView.map((s) => ({ s, sc: tokens.length ? score(index, s.id, tokens) : 1 })).filter((x) => x.sc > 0);
    const catCounts = new Map<string, number>();
    const objCounts = new Map<string, number>();
    for (const x of scored) {
      if (!objection || x.s.objection === objection) catCounts.set(x.s.category, (catCounts.get(x.s.category) ?? 0) + 1);
      if (x.s.objection && (category === 'all' || x.s.category === category))
        objCounts.set(x.s.objection, (objCounts.get(x.s.objection) ?? 0) + 1);
    }
    const total = scored.filter((x) => !objection || x.s.objection === objection).length;
    const list = scored
      .filter((x) => (category === 'all' || x.s.category === category) && (!objection || x.s.objection === objection))
      .sort((a, b) => {
        if (tokens.length && b.sc !== a.sc) return b.sc - a.sc;
        if (view.kind === 'top' && b.s.uses !== a.s.uses) return b.s.uses - a.s.uses;
        return (catOrder.get(a.s.category) ?? 99) - (catOrder.get(b.s.category) ?? 99) || a.s.id - b.s.id;
      })
      .map((x) => x.s);
    return { list, catCounts, objCounts, total };
  }, [scripts, view, tokens, index, category, objection, catOrder]);

  const patch = (fn: (d: AppData) => AppData) => setData((d) => d && fn(d));
  const replaceScript = (s: Script) => patch((d) => ({ ...d, scripts: d.scripts.map((x) => (x.id === s.id ? s : x)) }));

  const doCopy = async (s: Script, text: string, missing: number) => {
    await copyText(text);
    notify(missing > 0 ? `Copiado · ${missing} ${missing === 1 ? 'campo ficou vazio' : 'campos ficaram vazios'}` : 'Mensagem copiada');
    api.use(s.id).then(replaceScript, () => {});
  };

  /** Copiar do card: se faltar um campo livre, abre o painel já no primeiro campo. */
  const quickCopy = (s: Script) => {
    const missing = extractVars(s.body).filter((v) => !auto[v]?.trim() && varInfo(v)?.source !== 'omni');
    if (missing.length) {
      setFocusVars(true);
      setOpenId(s.id);
      return;
    }
    doCopy(s, fillVars(s.body, auto), 0);
  };

  const toggleFav = (s: Script) => {
    replaceScript({ ...s, favorite: !s.favorite });
    api.favorite(s.id, !s.favorite).then(replaceScript, (e) => {
      replaceScript(s);
      notify(e.message);
    });
  };

  const newScript = () =>
    setEditor({
      segmentId: view.kind === 'segment' ? view.id : segments[0]?.id ?? 0,
      title: '',
      category: category !== 'all' ? category : 'venda',
      objection,
      pain: '',
      trigger: '',
      body: '',
      tags: [],
    });

  const saveScript = async (d: ScriptDraft) => {
    const saved = await api.saveScript(d);
    patch((o) => ({ ...o, scripts: d.id ? o.scripts.map((x) => (x.id === saved.id ? saved : x)) : [...o.scripts, saved] }));
    setEditor(null);
    setOpenId(saved.id);
    setFocusVars(false);
    notify(d.id ? 'Script atualizado' : 'Script criado');
  };

  const deleteScript = (s: Script) =>
    setConfirm({
      title: 'Excluir este script?',
      message: `“${s.title}” sai da biblioteca para todos os atendentes. Não dá para desfazer.`,
      action: 'Excluir',
      onConfirm: async () => {
        try {
          await api.deleteScript(s.id);
          patch((o) => ({ ...o, scripts: o.scripts.filter((x) => x.id !== s.id) }));
          setOpenId(null);
          notify('Script excluído');
        } catch (e) {
          notify((e as Error).message);
        }
      },
    });

  const saveSegment = async (s: Partial<Segment>) => {
    const saved = await api.saveSegment(s);
    patch((o) => ({ ...o, segments: s.id ? o.segments.map((x) => (x.id === saved.id ? saved : x)) : [...o.segments, saved] }));
    setSegEditor(null);
    if (!s.id) setView({ kind: 'segment', id: saved.id });
    notify(s.id ? 'Segmento atualizado' : 'Segmento criado');
  };

  const deleteSegment = (seg: Partial<Segment>) => {
    const n = scripts.filter((x) => x.segmentId === seg.id).length;
    setConfirm({
      title: `Excluir “${seg.name}”?`,
      message: n ? `Os ${n} scripts deste segmento também serão excluídos. Não dá para desfazer.` : 'O segmento está vazio. Não dá para desfazer.',
      action: 'Excluir segmento',
      onConfirm: async () => {
        try {
          await api.deleteSegment(seg.id!);
          patch((o) => ({ ...o, segments: o.segments.filter((x) => x.id !== seg.id), scripts: o.scripts.filter((x) => x.segmentId !== seg.id) }));
          setSegEditor(null);
          notify('Segmento excluído');
        } catch (e) {
          notify((e as Error).message);
        }
      },
    });
  };

  // Atalhos: ⌘K ou / foca a busca; Esc fecha a camada de cima.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.matches?.('input, textarea, select');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        if (view.kind === 'settings') setView({ kind: 'all' });
        e.preventDefault();
        setTimeout(() => {
          searchRef.current?.focus();
          searchRef.current?.select();
        });
      } else if (e.key === 'Escape') {
        if (confirm) setConfirm(null);
        else if (editor) setEditor(null);
        else if (segEditor) setSegEditor(null);
        else if (openId !== null) setOpenId(null);
        else if (navOpen) setNavOpen(false);
        else if (document.activeElement === searchRef.current && query) setQuery('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirm, editor, segEditor, openId, navOpen, query, view.kind]);

  if (loadError)
    return (
      <div className="center-state">
        <h2>Não foi possível carregar</h2>
        <p className="muted">{loadError}</p>
        <button className="btn btn-primary" onClick={() => location.reload()}>
          Tentar de novo
        </button>
      </div>
    );
  if (!data || !catalog || !me) return <div className="center-state"><div className="spinner" /></div>;

  const seg = view.kind === 'segment' ? segById.get(view.id) : undefined;
  const title = view.kind === 'favorites' ? 'Favoritos' : view.kind === 'top' ? 'Mais usados' : seg?.name ?? 'Todos os scripts';
  const open = openId !== null ? scripts.find((s) => s.id === openId) : undefined;
  const filtering = !!tokens.length || category !== 'all' || !!objection;
  const roleLabel = catalog.roles.find((r) => r.key === me.role)?.label ?? '';

  return (
    <div className="app">
      <Sidebar
        segments={segments}
        scripts={scripts}
        view={view}
        open={navOpen}
        theme={theme}
        me={me}
        roleLabel={roleLabel}
        canEdit={canEdit}
        onTheme={onTheme}
        onView={(v) => {
          setView(v);
          setNavOpen(false);
        }}
        onNewSegment={() => setSegEditor({})}
        onEditSegment={(s) => setSegEditor(s)}
        onLogout={onLogout}
        onClose={() => setNavOpen(false)}
      />

      <main className="main">
        <div className="toolbar">
          <button className="icon-btn nav-toggle" aria-label="Abrir menu" onClick={() => setNavOpen(true)}>
            <Icon name="menu" size={20} />
          </button>
          <div className="search">
            <Icon name="search" size={17} />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (view.kind === 'settings') setView({ kind: 'all' });
              }}
              placeholder="Buscar scripts: cancelamento, está caro, follow-up…"
              aria-label="Buscar scripts"
            />
            {query ? (
              <button className="search-clear" aria-label="Limpar busca" onClick={() => setQuery('')}>
                <Icon name="x" size={12} />
              </button>
            ) : (
              <kbd>⌘K</kbd>
            )}
          </div>
          {canEdit && (
            <button className="btn btn-primary" onClick={newScript}>
              <Icon name="plus" size={16} /> <span className="hide-sm">Novo script</span>
            </button>
          )}
        </div>

        <div className="content">
          {view.kind === 'settings' ? (
            <Settings
              tab={view.tab}
              me={me}
              catalog={catalog}
              company={company}
              objections={objections}
              scripts={scripts}
              canEdit={canEdit}
              isAdmin={isAdmin}
              onTab={(tab) => setView({ kind: 'settings', tab })}
              onCompany={(companyName) => patch((d) => ({ ...d, settings: { ...d.settings, companyName } }))}
              onObjections={(list) => patch((d) => ({ ...d, objections: list }))}
              onObjectionRemoved={(key) =>
                patch((d) => ({
                  ...d,
                  objections: d.objections.filter((o) => o.key !== key),
                  scripts: d.scripts.map((s) => (s.objection === key ? { ...s, objection: null } : s)),
                }))
              }
              onMe={(u: User) => patch((d) => ({ ...d, me: u }))}
              confirm={setConfirm}
              notify={notify}
            />
          ) : (
            <>
              <header className="page-head">
                <div>
                  <h1>{title}</h1>
                  <p className="muted">
                    {list.length} {list.length === 1 ? 'script' : 'scripts'}
                    {tokens.length ? ` para “${query.trim()}”` : ''}
                  </p>
                </div>
                {filtering && (
                  <button
                    className="btn btn-plain"
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                      setObjection(null);
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </header>

              {!query && (
                <div className="suggest">
                  <span className="muted small">Experimente:</span>
                  {SUGGESTIONS.map((s) => (
                    <button key={s} className="link-chip" onClick={() => setQuery(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}

              <div className="seg-control cats" role="tablist" aria-label="Tipo de script">
                <button role="tab" aria-selected={category === 'all'} className={category === 'all' ? 'on' : ''} onClick={() => setCategory('all')}>
                  Todos <span className="n">{total}</span>
                </button>
                {catalog.categories.map((c) => (
                  <button
                    key={c.key}
                    role="tab"
                    aria-selected={category === c.key}
                    className={`${category === c.key ? 'on' : ''}${catCounts.get(c.key) ? '' : ' dim'}`}
                    onClick={() => setCategory(category === c.key ? 'all' : c.key)}
                  >
                    <span className={`cat-dot cat-${c.key}`} />
                    {c.label} <span className="n">{catCounts.get(c.key) ?? 0}</span>
                  </button>
                ))}
              </div>

              <div className="objections">
                <span className="objections-label">
                  <Icon name="bubble" size={14} /> Quando o cliente diz
                </span>
                <div className="objections-row">
                  {objections.map((o) => {
                    const n = objCounts.get(o.key) ?? 0;
                    if (!n && objection !== o.key) return null;
                    return (
                      <button key={o.key} className={`chip${objection === o.key ? ' on' : ''}`} onClick={() => setObjection(objection === o.key ? null : o.key)}>
                        “{o.label}” <span className="n">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {list.length ? (
                <div className="grid">
                  {list.map((s) => (
                    <ScriptCard
                      key={s.id}
                      script={s}
                      segment={segById.get(s.segmentId)}
                      showSegment={view.kind !== 'segment'}
                      categoryLabel={catLabel.get(s.category) ?? s.category}
                      objectionLabel={s.objection ? objLabel.get(s.objection) : undefined}
                      globals={auto}
                      onOpen={() => {
                        setFocusVars(false);
                        setOpenId(s.id);
                      }}
                      onCopy={() => quickCopy(s)}
                      onFavorite={() => toggleFav(s)}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <div className="empty-icon">
                    <Icon name={view.kind === 'favorites' ? 'star' : view.kind === 'top' ? 'flame' : 'search'} size={28} />
                  </div>
                  <h3>
                    {filtering
                      ? 'Nenhum script encontrado'
                      : view.kind === 'favorites'
                        ? 'Nenhum favorito ainda'
                        : view.kind === 'top'
                          ? 'Nada copiado ainda'
                          : 'Este segmento está vazio'}
                  </h3>
                  <p className="muted">
                    {filtering
                      ? 'Tente outra palavra ou limpe os filtros.'
                      : view.kind === 'favorites'
                        ? 'Toque na estrela de um script para guardá-lo aqui.'
                        : view.kind === 'top'
                          ? 'Os scripts copiados aparecem aqui, dos mais usados para os menos.'
                          : canEdit
                            ? 'Crie o primeiro script deste segmento.'
                            : 'Ainda não há scripts neste segmento.'}
                  </p>
                  {!filtering && view.kind === 'segment' && canEdit && (
                    <button className="btn btn-primary" onClick={newScript}>
                      <Icon name="plus" size={16} /> Novo script
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {open && (
        <ScriptSheet
          script={open}
          segment={segById.get(open.segmentId)}
          categoryLabel={catLabel.get(open.category) ?? open.category}
          objectionLabel={open.objection ? objLabel.get(open.objection) : undefined}
          auto={auto}
          canEdit={canEdit}
          focusVars={focusVars}
          onCopy={(text, missing) => doCopy(open, text, missing)}
          onFavorite={() => toggleFav(open)}
          onEdit={() => setEditor({ ...open })}
          onDuplicate={() => {
            const { id: _id, ...rest } = open;
            setEditor({ ...rest, title: `${open.title} (cópia)` });
          }}
          onDelete={() => deleteScript(open)}
          onClose={() => setOpenId(null)}
        />
      )}

      {editor && (
        <ScriptEditor
          initial={editor}
          segments={segments}
          catalog={catalog}
          objections={objections}
          values={auto}
          onObjectionCreated={(o) => {
            patch((d) => ({ ...d, objections: [...d.objections, o] }));
            notify('Objeção criada');
          }}
          onSave={saveScript}
          onClose={() => setEditor(null)}
        />
      )}

      {segEditor && (
        <SegmentEditor
          initial={segEditor}
          catalog={catalog}
          scriptCount={scripts.filter((x) => x.segmentId === segEditor.id).length}
          onSave={saveSegment}
          onDelete={() => deleteSegment(segEditor)}
          onClose={() => setSegEditor(null)}
        />
      )}

      {confirm && <Confirm state={confirm} onClose={() => setConfirm(null)} />}

      {toast && (
        <div className="toast" key={toast.id} role="status">
          <Icon name="check" size={15} /> {toast.text}
        </div>
      )}
    </div>
  );
}
