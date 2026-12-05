import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title = 'Confirmer l’action',
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.5)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4 eco-fade-in">
          <div className="modal-header border-0 pb-0">
            <div className="d-flex align-items-center gap-2">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: 36, height: 36, backgroundColor: '#fee2e2', color: '#dc2626' }}
              >
                <AlertTriangle size={18} />
              </div>
              <h2 className="h6 fw-bold mb-0">{title}</h2>
            </div>
            <button
              type="button"
              className="btn btn-link text-muted p-1"
              onClick={onCancel}
              disabled={loading}
              aria-label="Fermer"
            >
              <X size={18} />
            </button>
          </div>
          <div className="modal-body text-muted small pt-3">{message}</div>
          <div className="modal-footer border-0 pt-0">
            <button
              type="button"
              className="btn btn-light btn-sm px-3"
              onClick={onCancel}
              disabled={loading}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`btn btn-${confirmVariant} btn-sm px-3`}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? 'Traitement...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
