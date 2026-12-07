import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../app/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast-item ${toast.tone}`}>
          {toast.tone === 'success' && <CheckCircle2 size={16} color="var(--accent-emerald)" />}
          {toast.tone === 'info' && <Info size={16} color="var(--accent-sky)" />}
          {(toast.tone === 'warning' || toast.tone === 'error') && (
            <AlertCircle
              size={16}
              color={toast.tone === 'error' ? 'var(--accent-danger)' : 'var(--accent-amber)'}
            />
          )}
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            className="icon-button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Cerrar notificación"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
