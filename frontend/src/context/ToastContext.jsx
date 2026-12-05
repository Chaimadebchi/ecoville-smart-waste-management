import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'success', duration = 4000) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const showSuccess = useCallback((msg) => addToast(msg, 'success'), [addToast]);
  const showError = useCallback((msg) => addToast(msg, 'error', 5500), [addToast]);
  const showInfo = useCallback((msg) => addToast(msg, 'info'), [addToast]);

  return (
    <ToastContext.Provider value={{ showSuccess, showError, showInfo }}>
      {children}
      <div className="eco-toast-container" aria-live="polite">
        {toasts.map((toast) => {
          const isError = toast.type === 'error';
          const isInfo = toast.type === 'info';
          const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;
          const borderClass = isError
            ? 'border-danger'
            : isInfo
              ? 'border-info'
              : 'border-success';
          const textClass = isError
            ? 'text-danger'
            : isInfo
              ? 'text-info'
              : 'text-success';

          return (
            <div
              key={toast.id}
              className={`eco-card eco-fade-in p-3 d-flex align-items-start gap-2 border-start border-4 ${borderClass}`}
              role="alert"
            >
              <Icon size={18} className={`${textClass} flex-shrink-0 mt-1`} />
              <div className="small fw-medium flex-grow-1">{toast.message}</div>
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-muted"
                onClick={() => removeToast(toast.id)}
                aria-label="Fermer la notification"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast doit être utilisé à l’intérieur d’un ToastProvider.');
  }
  return ctx;
};
