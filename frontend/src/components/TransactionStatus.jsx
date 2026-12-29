import { ArrowUpRight, CheckCircle2, Clock, Loader2, X, XCircle } from 'lucide-react';

export function TransactionStatus({ txState, blockExplorerUrl, onReset }) {
  const { status, hash, blockNumber, message } = txState;

  if (status === 'idle') {
    return (
      <section className="card tx-card" aria-label="Transaction status">
        <div className="tx-header">
          <span className="eyebrow">TRANSACTION STATUS</span>
          <span className="tx-badge">IDLE</span>
        </div>
        <p className="tx-idle-text">
          No active transaction. Submit a mint to track live on-chain
          confirmation.
        </p>
      </section>
    );
  }

  const statusMeta = {
    submitting: { label: 'SIGNING', Icon: Loader2, spin: true },
    pending: { label: 'PENDING', Icon: Clock, spin: false },
    confirmed: { label: 'CONFIRMED', Icon: CheckCircle2, spin: false },
    failed: { label: 'FAILED', Icon: XCircle, spin: false },
  }[status];

  const Icon = statusMeta.Icon;

  return (
    <section className="card tx-card" aria-live="polite" aria-label="Transaction status">
      <div className="tx-header">
        <span className="eyebrow">TRANSACTION STATUS</span>
        <div className="tx-header-right">
          <span className="tx-badge active">
            <Icon size={12} className={statusMeta.spin ? 'spin' : undefined} />
            <span>{statusMeta.label}</span>
          </span>
          {(status === 'confirmed' || status === 'failed') && (
            <button
              type="button"
              className="icon-btn-minimal"
              onClick={onReset}
              aria-label="Clear transaction status"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <p className="tx-message">{message}</p>

      {hash && (
        <div className="tx-details">
          <div className="meta-row">
            <span className="meta-key">Tx Hash</span>
            {blockExplorerUrl ? (
              <a
                className="meta-link"
                href={`${blockExplorerUrl}/tx/${hash}`}
                target="_blank"
                rel="noreferrer"
                title={hash}
              >
                <code>{hash}</code>
                <ArrowUpRight size={12} />
              </a>
            ) : (
              <code className="meta-val" title={hash}>
                {hash}
              </code>
            )}
          </div>
          {blockNumber !== null && (
            <div className="meta-row">
              <span className="meta-key">Block</span>
              <code className="meta-val">#{blockNumber.toString()}</code>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
