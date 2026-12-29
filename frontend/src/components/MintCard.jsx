import { ArrowUpRight, Loader2, Lock, Wallet } from 'lucide-react';

export function MintCard({
  hasMetaMask,
  account,
  contractAddress,
  isOwner,
  isLoadingData,
  isConnecting,
  tokenData,
  txStatus,
  onConnect,
  onMint,
}) {
  const isBusy = txStatus === 'submitting' || txStatus === 'pending';
  const isSoldOut =
    tokenData.remainingSupply !== null && tokenData.remainingSupply <= 0n;

  const canMint =
    Boolean(account) &&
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
  }

  return (
    <section className="card mint-card" aria-label="Mint EGG">
      <div className="mint-card-header">
        <div>
          <span className="eyebrow">MINTING</span>
          <h2 className="card-title">Mint 1 EGG</h2>
        </div>
        <span className="badge-outline">1 EGG / TX</span>
      </div>

      <p className="mint-description">
        Execute <code>mintEgg()</code> on the <code>THE_EGG</code> contract.
        Each mint issues 1 EGG (10¹⁸ wei) up to the fixed 6 EGG cap.
      </p>

      <div className="contract-meta">
        <div className="meta-row">
          <span className="meta-key">Contract</span>
          <code className="meta-val" title={contractAddress}>
            {contractAddress}
          </code>
        </div>
        <div className="meta-row">
          <span className="meta-key">Access</span>
          <span className="meta-val">
            {!account
              ? 'Owner only (connect wallet)'
              : isLoadingData && !tokenData.owner
                ? 'Verifying owner...'
                : isOwner
                  ? 'Owner verified'
                  : 'Owner only — connected wallet is not owner'}
          </span>
        </div>
      </div>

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
