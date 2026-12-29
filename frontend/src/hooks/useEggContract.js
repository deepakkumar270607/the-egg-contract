import { useCallback, useEffect, useState } from 'react';
import {
  createPublicClient,
  createWalletClient,
  custom,
  formatUnits,
  http,
} from 'viem';
import {
  BLOCK_EXPLORER_URL,
  EXPECTED_CHAIN_ID,
  RPC_URL,
  THE_EGG_ABI,
  getChainConfig,
  getPreferredTargetChainId,
  isSupportedChain,
  isValidContractAddress,
  resolveContractAddress,
} from '../config/contract';

const INITIAL_TX_STATE = {
  status: 'idle', // 'idle' | 'submitting' | 'pending' | 'confirmed' | 'failed'
  hash: null,
  blockNumber: null,
  message: '',
};

const EMPTY_TOKEN_DATA = {
  name: 'THE EGG',
  symbol: 'EGG',
  decimals: 18,
  balance: null,
  totalSupply: null,
  maxEggs: null,
  owner: null,
};

function parseContractError(err) {
  const raw = err?.shortMessage || err?.message || 'Transaction failed.';
  const lower = raw.toLowerCase();

  if (err?.code === 4001 || lower.includes('user rejected') || lower.includes('user denied')) {
    return 'Transaction rejected in MetaMask.';
  }
  if (
    lower.includes('insufficient funds') ||
    lower.includes('exceeds the balance') ||
    lower.includes('intrinsic gas')
  ) {
    return 'Insufficient native balance to cover gas fees.';
  }
  if (raw.includes('Only 6 eggs allowed')) {
    return 'Maximum supply of 6 EGG has already been reached.';
  }
  if (raw.includes('OwnableUnauthorizedAccount')) {
    return 'Unauthorized: Only the contract owner can mint EGG tokens.';
  }
  if (
    lower.includes('returned no data') ||
    lower.includes('contract function') ||
    lower.includes('0x')
  ) {
    return 'THE_EGG contract not found at the configured address on this network.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('network error') ||
    lower.includes('timeout') ||
    err?.code === -32603
  ) {
    return 'RPC connection error. Check your network or RPC endpoint and try again.';
  }
  return raw;
}

export function useEggContract() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [error, setError] = useState(null);
  const [tokenData, setTokenData] = useState(EMPTY_TOKEN_DATA);
  const [txState, setTxState] = useState(INITIAL_TX_STATE);

  const hasMetaMask =
    typeof window !== 'undefined' && Boolean(window.ethereum);

  const contractAddress = resolveContractAddress(chainId);
  const hasValidAddress = isValidContractAddress(contractAddress);
  const networkSupported = chainId ? isSupportedChain(chainId) : true;
  const targetChainId = getPreferredTargetChainId();

  const buildPublicClient = useCallback((activeChainId) => {
    const chain = getChainConfig(activeChainId);
    const transport =
      RPC_URL && activeChainId === targetChainId
        ? http(RPC_URL)
        : custom(window.ethereum);

    return createPublicClient({ chain, transport });
  }, [targetChainId]);

  const fetchContractData = useCallback(
    async (activeAccount, activeChainId) => {
      if (!window.ethereum || !activeAccount || !activeChainId) {
        return;
      }

      if (!isSupportedChain(activeChainId)) {
        setTokenData(EMPTY_TOKEN_DATA);
        setError(
          EXPECTED_CHAIN_ID
            ? `Unsupported network (Chain ${activeChainId}). Please switch to Chain ${EXPECTED_CHAIN_ID}.`
            : `Unsupported network (Chain ${activeChainId}). Switch to Hardhat (31337) or Sepolia (11155111).`
        );
        return;
      }

      const activeAddress = resolveContractAddress(activeChainId);
      if (!isValidContractAddress(activeAddress)) {
        setTokenData(EMPTY_TOKEN_DATA);
        setError(
          'Contract address is not configured. Set VITE_CONTRACT_ADDRESS in frontend/.env.'
        );
        return;
      }

      setIsLoadingData(true);
      setError(null);

      try {
        const publicClient = buildPublicClient(activeChainId);

        const [name, symbol, decimals, balance, totalSupply, maxEggs, owner] =
          await Promise.all([
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'name',
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'symbol',
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'decimals',
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'balanceOf',
              args: [activeAccount],
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'totalSupply',
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'MAX_EGGS',
            }),
            publicClient.readContract({
              address: activeAddress,
              abi: THE_EGG_ABI,
              functionName: 'owner',
            }),
          ]);

        setTokenData({
          name,
          symbol,
          decimals: Number(decimals),
          balance,
          totalSupply,
          maxEggs,
          owner,
        });
      } catch (err) {
        setTokenData(EMPTY_TOKEN_DATA);
        setError(parseContractError(err));
      } finally {
        setIsLoadingData(false);
      }
    },
    [buildPublicClient]
  );

  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      setError('MetaMask is not detected. Please install MetaMask to continue.');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      const hexChainId = await window.ethereum.request({
        method: 'eth_chainId',
      });

      const nextAccount = accounts?.[0] || null;
      const nextChainId = hexChainId ? parseInt(hexChainId, 16) : null;

      setAccount(nextAccount);
      setChainId(nextChainId);

      if (nextAccount && nextChainId) {
        await fetchContractData(nextAccount, nextChainId);
      }
    } catch (err) {
      setError(parseContractError(err));
    } finally {
      setIsConnecting(false);
    }
  }, [fetchContractData]);

  const switchNetwork = useCallback(async (desiredChainId = targetChainId) => {
    if (!window.ethereum) return;
    setIsSwitchingNetwork(true);
    setError(null);

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${desiredChainId.toString(16)}` }],
      });
    } catch (err) {
      setError(parseContractError(err));
    } finally {
      setIsSwitchingNetwork(false);
    }
  }, [targetChainId]);

  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setError(null);
    setTxState(INITIAL_TX_STATE);
    setTokenData(EMPTY_TOKEN_DATA);
  }, []);

  const refreshData = useCallback(() => {
    if (account && chainId) {
      fetchContractData(account, chainId);
    }
  }, [account, chainId, fetchContractData]);

  const mintEgg = useCallback(async () => {
    // 1. Verify wallet connection
    if (!window.ethereum || !account || !chainId) {
      setError('Connect your MetaMask wallet before minting.');
      return;
    }

    // 2. Verify correct blockchain network
    if (!isSupportedChain(chainId)) {
      setError('Wrong network. Switch to a supported network before minting.');
      return;
    }

    // 3. Verify contract address
    const activeAddress = resolveContractAddress(chainId);
    if (!isValidContractAddress(activeAddress)) {
      setError('Contract address is missing or invalid.');
      return;
    }

    // 4. Check available supply
    if (
      tokenData.maxEggs !== null &&
      tokenData.totalSupply !== null &&
      tokenData.totalSupply >= tokenData.maxEggs
    ) {
      setError('Maximum supply of 6 EGG has already been reached.');
      return;
    }

    setError(null);
    setTxState({
      status: 'submitting',
      hash: null,
      blockNumber: null,
      message: 'Awaiting signature in MetaMask...',
    });

    try {
      const chain = getChainConfig(chainId);
      const publicClient = buildPublicClient(chainId);
      const walletClient = createWalletClient({
        account,
        chain,
        transport: custom(window.ethereum),
      });

      // 5. Submit mintEgg() through the connected wallet
      const { request } = await publicClient.simulateContract({
        address: activeAddress,
        abi: THE_EGG_ABI,
        functionName: 'mintEgg',
        account,
      });

      const hash = await walletClient.writeContract(request);

      // 6. Display pending transaction status
      setTxState({
        status: 'pending',
        hash,
        blockNumber: null,
        message: 'Transaction submitted. Waiting for confirmation...',
      });

      // 7. Wait for transaction receipt
      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      // 8. Display success only after confirmation
      if (receipt.status === 'success') {
        setTxState({
          status: 'confirmed',
          hash,
          blockNumber: receipt.blockNumber,
          message: 'Successfully minted 1 EGG.',
        });
        // 9. Refresh token balance and total supply
        await fetchContractData(account, chainId);
      } else {
        setTxState({
          status: 'failed',
          hash,
          blockNumber: receipt.blockNumber,
          message: 'Transaction reverted on-chain.',
        });
      }
    } catch (err) {
      const message = parseContractError(err);
      setError(message);
      setTxState({
        status: 'failed',
        hash: null,
        blockNumber: null,
        message,
      });
    }
  }, [account, chainId, tokenData.maxEggs, tokenData.totalSupply, buildPublicClient, fetchContractData]);

  useEffect(() => {
    if (!window.ethereum) return;

    let mounted = true;

    const syncExistingConnection = async () => {
      try {
        const accounts = await window.ethereum.request({
          method: 'eth_accounts',
        });
        if (!mounted || !accounts?.length) return;

        const hexChainId = await window.ethereum.request({
          method: 'eth_chainId',
        });
        const nextChainId = hexChainId ? parseInt(hexChainId, 16) : null;

        setAccount(accounts[0]);
        setChainId(nextChainId);

        if (nextChainId) {
          await fetchContractData(accounts[0], nextChainId);
        }
      } catch {
        // Silent check on mount
      }
    };

    const handleAccountsChanged = (accounts) => {
      const nextAccount = accounts?.[0] || null;
      setAccount(nextAccount);
      setTxState(INITIAL_TX_STATE);
      if (!nextAccount) {
        setTokenData(EMPTY_TOKEN_DATA);
        setError(null);
      } else if (chainId) {
        fetchContractData(nextAccount, chainId);
      }
    };

    const handleChainChanged = (hexChainId) => {
      const nextChainId = hexChainId ? parseInt(hexChainId, 16) : null;
      setChainId(nextChainId);
      setTxState(INITIAL_TX_STATE);
      if (account && nextChainId) {
        fetchContractData(account, nextChainId);
      }
    };

    syncExistingConnection();
    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      mounted = false;
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [account, chainId, fetchContractData]);

  const decimals = tokenData.decimals ?? 18;
  const formattedBalance =
    tokenData.balance !== null ? formatUnits(tokenData.balance, decimals) : null;
  const formattedTotalSupply =
    tokenData.totalSupply !== null
      ? formatUnits(tokenData.totalSupply, decimals)
      : null;
  const formattedMaxEggs =
    tokenData.maxEggs !== null ? formatUnits(tokenData.maxEggs, decimals) : '6';

  const remainingSupply =
    tokenData.maxEggs !== null && tokenData.totalSupply !== null
      ? tokenData.maxEggs - tokenData.totalSupply
      : null;

  const formattedRemaining =
    remainingSupply !== null
      ? formatUnits(remainingSupply > 0n ? remainingSupply : 0n, decimals)
      : null;

  const isOwner =
    Boolean(account && tokenData.owner) &&
    account.toLowerCase() === tokenData.owner.toLowerCase();

  return {
    hasMetaMask,
    account,
    chainId,
    chainName: getChainConfig(chainId)?.name || null,
    networkSupported,
    targetChainId,
    contractAddress,
    hasValidAddress,
    blockExplorerUrl: BLOCK_EXPLORER_URL,
    isConnecting,
    isSwitchingNetwork,
    isLoadingData,
    error,
    clearError: () => setError(null),
    tokenData: {
      ...tokenData,
      formattedBalance,
      formattedTotalSupply,
      formattedMaxEggs,
      remainingSupply,
      formattedRemaining,
    },
    isOwner,
    txState,
    resetTxState: () => setTxState(INITIAL_TX_STATE),
    connectWallet,
    switchNetwork,
    disconnectWallet,
    refreshData,
    mintEgg,
  };
}
