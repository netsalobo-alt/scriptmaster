import { useState } from 'react';
import { Icon } from '../icons';
import type { Catalog, Segment } from '../types';

interface Props {
  initial: Partial<Segment>;
  catalog: Catalog;
  scriptCount: number;
  onSave: (s: Partial<Segment>) => Promise<void>;
  onDelete: () => void;
  onClose: () => void;
}

export function SegmentEditor({ initial, catalog, scriptCount, onSave, onDelete, onClose }: Props) {
  const [s, setS] = useState<Partial<Segment>>({ icon: 'star', color: 'navy', ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave(s);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Segmento">
        <header className="modal-head">
          <button type="button" className="btn btn-plain" onClick={onClose}>
            Cancelar
          </button>
          <h2>{s.id ? 'Editar segmento' : 'Novo segmento'}</h2>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            Salvar
          </button>
        </header>
        <div className="modal-body">
          {error && <div className="alert">{error}</div>}
          <div className="seg-preview">
            <span className={`tile big tile-${s.color}`}>
              <Icon name={s.icon!} size={26} />
            </span>
            <input
              className="seg-name"
              autoFocus
              value={s.name ?? ''}
              onChange={(e) => setS({ ...s, name: e.target.value })}
              placeholder="Nome do segmento"
              required
            />
          </div>

          <div className="field">
            <span>Cor</span>
            <div className="swatches">
              {catalog.colors.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={c}
                  className={`swatch tile-${c}${s.color === c ? ' on' : ''}`}
                  onClick={() => setS({ ...s, color: c })}
                />
              ))}
            </div>
          </div>

          <div className="field">
            <span>Ícone</span>
            <div className="icon-pick">
              {catalog.icons.map((i) => (
                <button type="button" key={i} aria-label={i} className={s.icon === i ? 'on' : ''} onClick={() => setS({ ...s, icon: i })}>
                  <Icon name={i} size={20} />
                </button>
              ))}
            </div>
          </div>

          {s.id && (
            <button type="button" className="btn btn-danger-plain full" onClick={onDelete}>
              <Icon name="trash" size={15} /> Excluir segmento{scriptCount ? ` e ${scriptCount} scripts` : ''}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
