import { useState } from 'react';
import { Check, Copy, LogOut, RefreshCw, Wallet } from 'lucide-react';

function truncateAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function Navbar({
  account,
  chainName,
  isConnecting,
  isLoadingData,
  onConnect,
  onDisconnect,
  onRefresh,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard write unavailable
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div className="brand-text">
            <span className="brand-title">THE EGG</span>
            <span className="brand-subtitle">ERC-20 PROTOCOL</span>
          </div>
        </div>

        <nav className="nav-actions" aria-label="Wallet navigation">
          {account ? (
            <>
              {chainName && (
                <span className="network-pill" title={chainName}>
                  <span className="status-dot" aria-hidden="true" />
                  {chainName}
                </span>
              )}

              <button
                type="button"
                className="icon-btn"
                onClick={onRefresh}
                disabled={isLoadingData}
                aria-label="Refresh on-chain data"
                title="Refresh on-chain data"
              >
                <RefreshCw
                  size={15}
                  className={isLoadingData ? 'spin' : undefined}
                />
              </button>

              <div className="wallet-pill">
                <span className="wallet-address" title={account}>
                  {truncateAddress(account)}
                </span>
                <button
                  type="button"
                  className="wallet-pill-action"
                  onClick={handleCopy}
                  aria-label="Copy wallet address"
                  title="Copy address"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </button>
                <button
                  type="button"
                  className="wallet-pill-action"
                  onClick={onDisconnect}
                  aria-label="Disconnect wallet"
                  title="Disconnect"
                >
                  <LogOut size={13} />
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={onConnect}
              disabled={isConnecting}
            >
              <Wallet size={15} />
              <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
