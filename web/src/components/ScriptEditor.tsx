import { useEffect, useRef, useState } from 'react';
import { Icon } from '../icons';
import { renderRich, varLabel } from '../rich';
import type { Catalog, Objection, ScriptDraft, Segment } from '../types';
import { ObjectionDialog } from './ObjectionDialog';

interface Props {
  initial: ScriptDraft;
  segments: Segment[];
  catalog: Catalog;
  objections: Objection[];
  values: Record<string, string>;
  onObjectionCreated: (o: Objection) => void;
  onSave: (d: ScriptDraft) => Promise<void>;
  onClose: () => void;
}

/** Atalhos para as variáveis mais usadas do Omni; o resto fica em "Todas". */
const QUICK_VARS = ['saudacao', 'contato.nome', 'atendente', 'empresa', 'cliente.plano', 'cliente.vencimento', 'cliente.valor_fatura', 'protocolo'];

export function ScriptEditor({ initial, segments, catalog, objections, values, onObjectionCreated, onSave, onClose }: Props) {
  const [d, setD] = useState<ScriptDraft>(initial);
  const [newObjection, setNewObjection] = useState(false);
  const [picker, setPicker] = useState(false);
  const [freeVar, setFreeVar] = useState('');
  const pickerRef = useRef<HTMLDivElement>(null);
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const set = <K extends keyof ScriptDraft>(k: K, v: ScriptDraft[K]) => setD((o) => ({ ...o, [k]: v }));

  const insertVar = (v: string) => {
    const el = bodyRef.current;
    const token = `{{${v}}}`;
    if (!el) return set('body', d.body + token);
    const start = el.selectionStart;
    const next = d.body.slice(0, start) + token + d.body.slice(el.selectionEnd);
    set('body', next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  useEffect(() => {
    if (!picker) return;
    const close = (e: MouseEvent) => !pickerRef.current?.contains(e.target as Node) && setPicker(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [picker]);

  const groups = catalog.variables.reduce<Record<string, typeof catalog.variables>>((acc, v) => {
    (acc[v.group] ||= []).push(v);
    return acc;
  }, {});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({ ...d, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal wide" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Editor de script">
        <header className="modal-head">
          <button type="button" className="btn btn-plain" onClick={onClose}>
            Cancelar
          </button>
          <h2>{d.id ? 'Editar script' : 'Novo script'}</h2>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar'}
          </button>
        </header>

        <div className="modal-body editor">
          <div className="editor-form">
            {error && <div className="alert">{error}</div>}
            <label className="field">
              <span>Título</span>
              <input autoFocus value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="Ex.: Rebater “está caro” com custo por dia" required />
            </label>

            <div className="row-2">
              <label className="field">
                <span>Segmento</span>
                <select value={d.segmentId} onChange={(e) => set('segmentId', Number(e.target.value))}>
                  {segments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field">
                <span>Objeção que rebate</span>
                <div className="select-add">
                  <select aria-label="Objeção que rebate" value={d.objection ?? ''} onChange={(e) => set('objection', e.target.value || null)}>
                    <option value="">Nenhuma</option>
                    {objections.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="add-btn" title="Nova objeção" aria-label="Nova objeção" onClick={() => setNewObjection(true)}>
                    <Icon name="plus" size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="field">
              <span>Tipo</span>
              <div className="chip-pick">
                {catalog.categories.map((c) => (
                  <button
                    type="button"
                    key={c.key}
                    className={`chip cat-${c.key}${d.category === c.key ? ' on' : ''}`}
                    onClick={() => set('category', c.key)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Quando o cliente diz</span>
              <input value={d.trigger} onChange={(e) => set('trigger', e.target.value)} placeholder="Ex.: Achei caro, vou pensar." />
            </label>

            <label className="field">
              <span>Dor do cliente</span>
              <textarea rows={2} value={d.pain} onChange={(e) => set('pain', e.target.value)} placeholder="O que está por trás da fala: medo, comparação, falta de dinheiro…" />
            </label>

            <div className="field">
              <span>Script</span>
              <div className="var-bar">
                {QUICK_VARS.map((v) => (
                  <button type="button" key={v} className="chip mini label" title={`{{${v}}}`} onClick={() => insertVar(v)}>
                    + {varLabel(v)}
                  </button>
                ))}
                <div className="picker-wrap" ref={pickerRef}>
                  <button type="button" className={`chip mini strong${picker ? ' on' : ''}`} onClick={() => setPicker((x) => !x)}>
                    <Icon name="braces" size={13} /> Todas
                  </button>
                  {picker && (
                    <div className="picker" role="menu">
                      {Object.entries(groups).map(([g, list]) => (
                        <div key={g} className="picker-group">
                          <div className="picker-title">{g === 'ScriptMaster' ? 'ScriptMaster' : `Omni · ${g}`}</div>
                          {list.map((v) => (
                            <button
                              type="button"
                              key={v.key}
                              className="picker-item"
                              onClick={() => {
                                insertVar(v.key);
                                setPicker(false);
                              }}
                            >
                              <span>{v.label}</span>
                              <code>{`{{${v.key}}}`}</code>
                            </button>
                          ))}
                        </div>
                      ))}
                      <div className="picker-group">
                        <div className="picker-title">Campo livre (o atendente preenche)</div>
                        <div className="picker-free">
                          <input
                            value={freeVar}
                            onChange={(e) => setFreeVar(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
                            placeholder="ex.: velocidade"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (freeVar) {
                                  insertVar(freeVar);
                                  setFreeVar('');
                                  setPicker(false);
                                }
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-soft sm"
                            disabled={!freeVar}
                            onClick={() => {
                              insertVar(freeVar);
                              setFreeVar('');
                              setPicker(false);
                            }}
                          >
                            Inserir
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <textarea
                ref={bodyRef}
                rows={10}
                className="mono-ish"
                value={d.body}
                onChange={(e) => set('body', e.target.value)}
                placeholder={'{{saudacao}}, {{contato.nome}}! Aqui é {{atendente}}…'}
                required
              />
              <small className="muted">
                Variáveis do Omni (<code>{'{{contato.nome}}'}</code>, <code>{'{{cliente.plano}}'}</code>…) o Omni preenche no envio com os dados do IXC.
                Campos livres o atendente preenche. <code>*negrito*</code> e <code>_itálico_</code> como no WhatsApp.
              </small>
            </div>

            <label className="field">
              <span>Etiquetas</span>
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="preço, upgrade, primeiro contato" />
            </label>
          </div>

          <div className="editor-preview">
            <div className="section-title">
              <Icon name="sparkles" size={14} /> Pré-visualização
            </div>
            <div className="bubble-stage tall">
              <div className="bubble">{d.body ? renderRich(d.body, values) : <span className="muted">A mensagem aparece aqui.</span>}</div>
            </div>
            <div className="legend">
              <span className="var filled">preenchida</span>
              <span className="var omni">o Omni preenche</span>
              <span className="var">o atendente preenche</span>
            </div>
          </div>
        </div>
      </form>
      {newObjection && (
        <ObjectionDialog
          onClose={() => setNewObjection(false)}
          onSaved={(o) => {
            onObjectionCreated(o);
            set('objection', o.key);
            setNewObjection(false);
          }}
        />
      )}
    </div>
  );
}
