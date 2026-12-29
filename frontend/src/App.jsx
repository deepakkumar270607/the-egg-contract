import { Navbar } from './components/Navbar';
import { ErrorBanner } from './components/ErrorBanner';
import { StatsGrid } from './components/StatsGrid';
import { MintCard } from './components/MintCard';
import { TransactionStatus } from './components/TransactionStatus';
import { useEggContract } from './hooks/useEggContract';
import './App.css';

function App() {
  const {
    hasMetaMask,
    account,
    chainName,
    networkSupported,
    targetChainId,
    contractAddress,
    hasValidAddress,
    blockExplorerUrl,
    isConnecting,
    isSwitchingNetwork,
    isLoadingData,
    error,
    clearError,
    tokenData,
    isOwner,
    txState,
    resetTxState,
    connectWallet,
    switchNetwork,
    disconnectWallet,
    refreshData,
    mintEgg,
  } = useEggContract();

  return (
    <div className="app-shell">
      <Navbar
        account={account}
        chainName={chainName}
        isConnecting={isConnecting}
        isLoadingData={isLoadingData}
        onConnect={connectWallet}
        onDisconnect={disconnectWallet}
        onRefresh={refreshData}
      />

      <main className="main-container">
        <section className="hero-header">
          <span className="eyebrow">MONOCHROME ERC-20 DASHBOARD</span>
          <h1>{tokenData.name || 'THE EGG'}</h1>
          <p className="hero-subtitle">
            Fixed-supply ERC-20 token capped at {tokenData.formattedMaxEggs}{' '}
            {tokenData.symbol || 'EGG'}. Connect MetaMask to inspect live
            on-chain supply and mint.
          </p>
        </section>

        <ErrorBanner message={error} onDismiss={clearError} />

        <StatsGrid
          isConnected={Boolean(account) && networkSupported}
          isLoading={isLoadingData}
          tokenData={tokenData}
        />

        <div className="dashboard-columns">
          <MintCard
            hasMetaMask={hasMetaMask}
            account={account}
            networkSupported={networkSupported}
            targetChainId={targetChainId}
            contractAddress={contractAddress}
            hasValidAddress={hasValidAddress}
            blockExplorerUrl={blockExplorerUrl}
            isOwner={isOwner}
            isLoadingData={isLoadingData}
            isConnecting={isConnecting}
            isSwitchingNetwork={isSwitchingNetwork}
            tokenData={tokenData}
            txStatus={txState.status}
            onConnect={connectWallet}
            onSwitchNetwork={switchNetwork}
            onMint={mintEgg}
          />

          <TransactionStatus
            txState={txState}
            blockExplorerUrl={blockExplorerUrl}
            onReset={resetTxState}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
