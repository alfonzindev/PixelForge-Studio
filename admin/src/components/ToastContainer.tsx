import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAdmin } from '../app/AdminContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useAdmin();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.tone}`}>
          {t.tone === 'success' && <CheckCircle2 size={16} color="var(--accent-emerald)" />}
          {t.tone === 'info' && <Info size={16} color="var(--accent-indigo)" />}
          {(t.tone === 'warning' || t.tone === 'error') && (
            <AlertCircle
              size={16}
              color={t.tone === 'error' ? 'var(--accent-danger)' : 'var(--accent-amber)'}
            />
          )}
          <span style={{ flex: 1 }}>{t.message}</span>
          <button type="button" className="icon-button" onClick={() => dismissToast(t.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
