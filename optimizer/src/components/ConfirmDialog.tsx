import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {danger && (
              <span className="stat-icon" style={{ background: 'var(--accent-danger-soft)', color: 'var(--accent-danger)' }}>
                <AlertTriangle size={18} />
              </span>
            )}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onCancel} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <p style={{ fontSize: 13, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
          {description}
        </p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
