import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../icons';
import { extractVars, fillVars, renderRich, varInfo, varLabel } from '../rich';
import type { Script, Segment } from '../types';

interface Props {
  script: Script;
  segment?: Segment;
  categoryLabel: string;
  objectionLabel?: string;
  auto: Record<string, string>;
  canEdit: boolean;
  focusVars: boolean;
  onCopy: (text: string, missing: number) => void;
  onFavorite: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function ScriptSheet(p: Props) {
  const { script } = p;
  const vars = useMemo(() => extractVars(script.body), [script.body]);
  const [local, setLocal] = useState<Record<string, string>>({});
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => setLocal({}), [script.id]);
  useEffect(() => {
    if (p.focusVars) setTimeout(() => firstInput.current?.focus(), 280);
  }, [script.id, p.focusVars]);

  const values = { ...p.auto, ...local };
  // Automáticas já resolvidas não pedem campo; as do Omni são opcionais; as livres o atendente precisa preencher.
  const autoFilled = vars.filter((v) => p.auto[v]?.trim());
  const omniVars = vars.filter((v) => !p.auto[v]?.trim() && varInfo(v)?.source === 'omni');
  const freeVars = vars.filter((v) => !p.auto[v]?.trim() && varInfo(v)?.source !== 'omni');
  const missing = freeVars.filter((v) => !values[v]?.trim()).length;
  const omniLeft = omniVars.filter((v) => !values[v]?.trim()).length;
  const set = (k: string, v: string) => setLocal((o) => ({ ...o, [k]: v }));
  const fieldOrder = [...freeVars, ...omniVars];

  return (
    <div className="sheet-wrap" onMouseDown={(e) => e.target === e.currentTarget && p.onClose()}>
      <aside className="sheet" role="dialog" aria-modal="true" aria-label={script.title}>
        <header className="sheet-head">
          <div className="sheet-pills">
            <span className={`pill cat-${script.category}`}>{p.categoryLabel}</span>
            {p.segment && (
              <span className="card-seg">
                <span className={`dot tile-${p.segment.color}`} />
                {p.segment.name}
              </span>
            )}
          </div>
          <div className="sheet-tools">
            <button className={`icon-btn fav${script.favorite ? ' on' : ''}`} title="Favorito" aria-label="Favorito" onClick={p.onFavorite}>
              <Icon name="star" size={17} filled={script.favorite} />
            </button>
            {p.canEdit && (
              <>
                <button className="icon-btn" title="Editar" aria-label="Editar" onClick={p.onEdit}>
                  <Icon name="pencil" size={16} />
                </button>
                <button className="icon-btn" title="Duplicar" aria-label="Duplicar" onClick={p.onDuplicate}>
                  <Icon name="duplicate" size={16} />
                </button>
                <button className="icon-btn danger" title="Excluir" aria-label="Excluir" onClick={p.onDelete}>
                  <Icon name="trash" size={16} />
                </button>
              </>
            )}
            <span className="tool-sep" />
            <button className="icon-btn" title="Fechar (Esc)" aria-label="Fechar" onClick={p.onClose}>
              <Icon name="x" size={18} />
            </button>
          </div>
        </header>

        <div className="sheet-scroll">
          <h2 className="sheet-title">{script.title}</h2>

          <div className="facts">
            {script.trigger && (
              <div className="fact">
                <div className="fact-label">
                  <Icon name="bubble" size={14} /> Quando o cliente diz
                </div>
                <p className="fact-quote">“{script.trigger}”</p>
              </div>
            )}
            {script.pain && (
              <div className="fact">
                <div className="fact-label">
                  <Icon name="pulse" size={14} /> Dor do cliente
                </div>
                <p>{script.pain}</p>
              </div>
            )}
            {p.objectionLabel && (
              <div className="fact">
                <div className="fact-label">
                  <Icon name="shield" size={14} /> Objeção que rebate
                </div>
                <p>{p.objectionLabel}</p>
              </div>
            )}
          </div>

          {fieldOrder.length > 0 && (
            <section className="vars">
              <div className="section-title">Personalizar</div>
              <div className="vars-grid">
                {fieldOrder.map((k, i) => {
                  const omni = omniVars.includes(k);
                  return (
                    <label key={k} className="field">
                      <span>
                        {varLabel(k)}
                        {omni && <em className="hint omni-hint"> · Omni</em>}
                      </span>
                      <input
                        ref={i === 0 ? firstInput : undefined}
                        value={local[k] ?? ''}
                        onChange={(e) => set(k, e.target.value)}
                        placeholder={omni ? `Ex.: ${varInfo(k)?.example ?? ''} (opcional)` : varLabel(k)}
                      />
                    </label>
                  );
                })}
              </div>
            </section>
          )}
          {autoFilled.length > 0 && (
            <p className="auto-note">
              <Icon name="check" size={13} /> Preenchido automaticamente: {autoFilled.map((k) => varLabel(k).toLowerCase()).join(', ')}.
            </p>
          )}

          <section>
            <div className="section-title">Mensagem</div>
            <div className="bubble-stage">
              <div className="bubble">{renderRich(script.body, values)}</div>
            </div>
          </section>

          {script.tags.length > 0 && (
            <div className="tags">
              {script.tags.map((t) => (
                <span key={t} className="tag">
                  <Icon name="tag" size={12} /> {t}
                </span>
              ))}
            </div>
          )}
        </div>

        <footer className="sheet-foot">
          <span className="muted small">
            {missing > 0
              ? `${missing} ${missing === 1 ? 'campo vazio' : 'campos vazios'}`
              : omniLeft > 0
                ? `${omniLeft} ${omniLeft === 1 ? 'variável fica' : 'variáveis ficam'} para o Omni`
                : 'Pronto para enviar'}
          </span>
          <button className="btn btn-primary lg" onClick={() => p.onCopy(fillVars(script.body, values), missing)}>
            <Icon name="copy" size={16} /> Copiar mensagem
          </button>
        </footer>
      </aside>
    </div>
  );
}
