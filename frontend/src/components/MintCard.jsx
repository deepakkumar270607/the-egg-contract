import { ArrowUpRight, Loader2, Lock, RefreshCw, Wallet } from 'lucide-react';

export function MintCard({
  hasMetaMask,
  account,
  networkSupported,
  targetChainId,
  contractAddress,
  hasValidAddress,
  blockExplorerUrl,
  isOwner,
  isLoadingData,
  isConnecting,
  isSwitchingNetwork,
  tokenData,
  txStatus,
  onConnect,
  onSwitchNetwork,
  onMint,
}) {
  const isBusy = txStatus === 'submitting' || txStatus === 'pending';
  const isSoldOut =
    tokenData.remainingSupply !== null && tokenData.remainingSupply <= 0n;

  const canMint =
    Boolean(account) &&
    networkSupported &&
    hasValidAddress &&
    !isBusy &&
    !isLoadingData &&
    !isSoldOut &&
    tokenData.totalSupply !== null &&
    isOwner;

  let buttonLabel = 'Mint 1 EGG';
  if (txStatus === 'submitting') {
    buttonLabel = 'Confirm in MetaMask...';
  } else if (txStatus === 'pending') {
    buttonLabel = 'Minting 1 EGG...';
  } else if (isSoldOut) {
    buttonLabel = 'Max Supply Reached';
  } else if (account && tokenData.owner && !isOwner) {
    buttonLabel = 'Unauthorized (Owner Only)';
  }

  return (
    <section className="card mint-card" aria-label="Mint EGG">
      <div className="mint-card-header">
        <div>
          <span className="eyebrow">MINTING</span>
          <h2 className="card-title">Mint 1 {tokenData.symbol || 'EGG'}</h2>
        </div>
        <span className="badge-outline">
          1 {tokenData.symbol || 'EGG'} / TX
        </span>
      </div>

      <p className="mint-description">
        Execute <code>mintEgg()</code> on <code>{tokenData.name || 'THE EGG'}</code>{' '}
        ({tokenData.decimals} decimals). Each mint issues 1 EGG up to the fixed{' '}
        {tokenData.formattedMaxEggs} EGG cap.
      </p>

      <div className="contract-meta">
        <div className="meta-row">
          <span className="meta-key">Contract</span>
          {hasValidAddress && blockExplorerUrl ? (
            <a
              className="meta-link"
              href={`${blockExplorerUrl}/address/${contractAddress}`}
              target="_blank"
              rel="noreferrer"
              title={contractAddress}
            >
              <code>{contractAddress}</code>
              <ArrowUpRight size={12} />
            </a>
          ) : (
            <code className="meta-val" title={contractAddress || 'Not configured'}>
              {contractAddress || 'Not configured'}
            </code>
          )}
        </div>
        <div className="meta-row">
          <span className="meta-key">Access</span>
          <span className="meta-val">
            {!account
              ? 'Owner only (connect wallet)'
              : !networkSupported
                ? 'Unsupported network'
                : isLoadingData && !tokenData.owner
                  ? 'Verifying owner...'
                  : isOwner
                    ? 'Owner verified'
                    : 'Unauthorized — connected wallet is not contract owner'}
          </span>
        </div>
      </div>

      {account && networkSupported && tokenData.owner && !isOwner && (
        <div className="unauthorized-note" role="status">
          <Lock size={14} />
          <span>
            Unauthorized: Only the contract owner can mint EGG tokens.
          </span>
        </div>
      )}

      {!hasMetaMask ? (
        <a
          className="btn-primary btn-full"
          href="https://metamask.io/download/"
          target="_blank"
          rel="noreferrer"
        >
          <span>Install MetaMask</span>
          <ArrowUpRight size={15} />
        </a>
      ) : !account ? (
        <button
          type="button"
          className="btn-primary btn-full"
          onClick={onConnect}
          disabled={isConnecting}
        >
          <Wallet size={15} />
          <span>{isConnecting ? 'Connecting...' : 'Connect Wallet to Mint'}</span>
        </button>
      ) : !networkSupported ? (
        <button
          type="button"
          className="btn-primary btn-full"
          onClick={() => onSwitchNetwork(targetChainId)}
          disabled={isSwitchingNetwork}
        >
          <RefreshCw size={15} className={isSwitchingNetwork ? 'spin' : undefined} />
          <span>
            {isSwitchingNetwork
              ? 'Switching Network...'
              : `Switch to Chain ${targetChainId}`}
          </span>
        </button>
      ) : (
        <button
          type="button"
          className="btn-primary btn-full"
          onClick={onMint}
          disabled={!canMint}
        >
          {isBusy ? (
            <Loader2 size={15} className="spin" />
          ) : !isOwner && tokenData.owner ? (
            <Lock size={15} />
          ) : null}
          <span>{buttonLabel}</span>
        </button>
      )}
    </section>
  );
}
