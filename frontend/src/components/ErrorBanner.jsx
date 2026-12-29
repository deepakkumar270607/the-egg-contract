import { AlertCircle, X } from 'lucide-react';

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div className="error-content">
        <AlertCircle size={16} className="error-icon" />
        <span>{message}</span>
      </div>
      <button
        type="button"
        className="icon-btn-minimal"
        onClick={onDismiss}
        aria-label="Dismiss error"
      >
        <X size={15} />
      </button>
    </div>
  );
}
