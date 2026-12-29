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
    contractAddress,
    isConnecting,
    isLoadingData,
    error,
    clearError,
    tokenData,
    isOwner,
    txState,
    resetTxState,
    connectWallet,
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
          <h1>THE EGG</h1>
          <p className="hero-subtitle">
            Fixed-supply ERC-20 token capped at 6 EGG. Connect MetaMask to
            inspect live on-chain supply and mint.
          </p>
        </section>

        <ErrorBanner message={error} onDismiss={clearError} />

        <StatsGrid
          isConnected={Boolean(account)}
          isLoading={isLoadingData}
          tokenData={tokenData}
        />

        <div className="dashboard-columns">
          <MintCard
            hasMetaMask={hasMetaMask}
            account={account}
            contractAddress={contractAddress}
            isOwner={isOwner}
            isLoadingData={isLoadingData}
            isConnecting={isConnecting}
            tokenData={tokenData}
            txStatus={txState.status}
            onConnect={connectWallet}
            onMint={mintEgg}
          />

          <TransactionStatus txState={txState} onReset={resetTxState} />
        </div>
      </main>
    </div>
  );
}

export default App;
