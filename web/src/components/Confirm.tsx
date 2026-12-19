export interface ConfirmState {
  title: string;
  message: string;
  action: string;
  onConfirm: () => void;
}

/** Alerta no estilo do macOS: título, explicação e duas ações. */
export function Confirm({ state, onClose }: { state: ConfirmState; onClose: () => void }) {
  return (
    <div className="modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="alert-dialog" role="alertdialog" aria-modal="true" aria-label={state.title}>
        <h3>{state.title}</h3>
        <p>{state.message}</p>
        <div className="alert-actions">
          <button className="btn btn-soft" autoFocus onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn btn-danger"
            onClick={() => {
              state.onConfirm();
              onClose();
            }}
          >
            {state.action}
          </button>
        </div>
      </div>
    </div>
  );
}
