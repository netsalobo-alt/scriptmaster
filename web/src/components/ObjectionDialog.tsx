import { useState } from 'react';
import { api } from '../api';
import type { Objection } from '../types';

/** Criar ou editar uma objeção ("Quando o cliente diz…"). Usado no editor de script e nas Configurações. */
export function ObjectionDialog({
  initial,
  onSaved,
  onClose,
}: {
  initial?: Objection;
  onSaved: (o: Objection) => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? '');
  const [keywords, setKeywords] = useState(initial?.keywords ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    setError('');
    try {
      const o = initial ? await api.updateObjection(initial.key, { label, keywords }) : await api.createObjection({ label, keywords });
      onSaved(o);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-wrap top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal small" onSubmit={submit} role="dialog" aria-modal="true" aria-label="Objeção">
        <header className="modal-head">
          <button type="button" className="btn btn-plain" onClick={onClose}>
            Cancelar
          </button>
          <h2>{initial ? 'Editar objeção' : 'Nova objeção'}</h2>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {initial ? 'Salvar' : 'Adicionar'}
          </button>
        </header>
        <div className="modal-body">
          {error && <div className="alert">{error}</div>}
          <label className="field">
            <span>Quando o cliente diz</span>
            <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Ex.: Vou ver com a operadora atual" required maxLength={80} />
          </label>
          <label className="field">
            <span>Palavras-chave para a busca</span>
            <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="operadora atual renovar contrato" maxLength={300} />
            <small className="muted">Outras formas de o cliente dizer o mesmo. Ajudam a busca a achar os scripts.</small>
          </label>
        </div>
      </form>
    </div>
  );
}
