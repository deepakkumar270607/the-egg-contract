import { Coins, Layers, ShieldCheck, Sparkles } from 'lucide-react';

function StatValue({ isConnected, isLoading, value, suffix }) {
  if (!isConnected) {
    return <span className="stat-value muted">—</span>;
  }
  if (isLoading && value === null) {
    return <span className="stat-skeleton" aria-label="Loading" />;
  }
  if (value === null) {
    return <span className="stat-value muted">—</span>;
  }
  return (
    <span className="stat-value">
      {value}
      {suffix ? <span className="stat-unit"> {suffix}</span> : null}
    </span>
  );
}

export function StatsGrid({ isConnected, isLoading, tokenData }) {
  const {
    formattedBalance,
    formattedTotalSupply,
    formattedMaxEggs,
    formattedRemaining,
    symbol,
    totalSupply,
    maxEggs,
  } = tokenData;

  const progressPercent =
    isConnected &&
    totalSupply !== null &&
    maxEggs !== null &&
    maxEggs > 0n
      ? Math.min(100, Number((totalSupply * 100n) / maxEggs))
      : 0;

  return (
    <section className="stats-section" aria-label="Token metrics">
      <div className="stats-grid">
        <article className="card stat-card">
          <div className="stat-header">
            <span className="stat-label">YOUR BALANCE</span>
            <Coins size={15} className="stat-icon" />
          </div>
          <StatValue
            isConnected={isConnected}
            isLoading={isLoading}
            value={formattedBalance}
            suffix={symbol}
          />
          <p className="stat-caption">
            {isConnected ? 'Held in connected wallet' : 'Connect wallet to view'}
          </p>
        </article>

        <article className="card stat-card">
          <div className="stat-header">
            <span className="stat-label">TOTAL SUPPLY</span>
            <Layers size={15} className="stat-icon" />
          </div>
          <StatValue
            isConnected={isConnected}
            isLoading={isLoading}
            value={formattedTotalSupply}
            suffix={symbol}
          />
          <p className="stat-caption">Circulating on-chain supply</p>
        </article>

        <article className="card stat-card">
          <div className="stat-header">
            <span className="stat-label">MAXIMUM SUPPLY</span>
            <ShieldCheck size={15} className="stat-icon" />
          </div>
          <span className="stat-value">
            {formattedMaxEggs}
            <span className="stat-unit"> {symbol}</span>
          </span>
          <p className="stat-caption">Immutable contract cap</p>
        </article>

        <article className="card stat-card">
          <div className="stat-header">
            <span className="stat-label">REMAINING SUPPLY</span>
            <Sparkles size={15} className="stat-icon" />
          </div>
          <StatValue
            isConnected={isConnected}
            isLoading={isLoading}
            value={formattedRemaining}
            suffix={symbol}
          />
          <p className="stat-caption">Available to mint</p>
        </article>
      </div>

      <div className="card supply-bar-card">
        <div className="supply-bar-header">
          <span className="stat-label">MINT PROGRESS</span>
          <span className="supply-bar-meta">
            {isConnected && formattedTotalSupply !== null
              ? `${formattedTotalSupply} / ${formattedMaxEggs} ${symbol} (${progressPercent}%)`
              : `0 / ${formattedMaxEggs} ${symbol}`}
          </span>
        </div>
        <div
          className="supply-track"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="supply-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </section>
  );
}
