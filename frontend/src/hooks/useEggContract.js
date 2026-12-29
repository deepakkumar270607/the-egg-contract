import { useCallback, useEffect, useState } from 'react';
import { createPublicClient, createWalletClient, custom, formatEther } from 'viem';
import {
  DEFAULT_CONTRACT_ADDRESS,
  THE_EGG_ABI,
  getChainConfig,
} from '../config/contract';

const INITIAL_TX_STATE = {
  status: 'idle', // 'idle' | 'submitting' | 'pending' | 'confirmed' | 'failed'
  hash: null,
  blockNumber: null,
  message: '',
};

function parseContractError(err) {
  const raw = err?.shortMessage || err?.message || 'Transaction failed.';
  if (raw.includes('User rejected') || err?.code === 4001) {
    return 'Transaction rejected in MetaMask.';
  }
  if (raw.includes('Only 6 eggs allowed')) {
    return 'Maximum supply of 6 EGG has already been reached.';
  }
  if (raw.includes('OwnableUnauthorizedAccount')) {
    return 'Only the contract owner can mint EGG tokens.';
  }
  if (raw.includes('returned no data') || raw.includes('0x')) {
    return 'Contract not found on the selected network. Verify the network and contract address.';
  }
  return raw;
}

export function useEggContract() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [error, setError] = useState(null);

  const [tokenData, setTokenData] = useState({
    balance: null,
    totalSupply: null,
    maxEggs: null,
    owner: null,
    symbol: 'EGG',
  });

  const [txState, setTxState] = useState(INITIAL_TX_STATE);

  const hasMetaMask =
    typeof window !== 'undefined' && Boolean(window.ethereum);

  const fetchContractData = useCallback(
    async (activeAccount, activeChainId) => {
      if (!window.ethereum || !activeAccount || !activeChainId) {
        return;
      }

      setIsLoadingData(true);
      setError(null);

      try {
        const chain = getChainConfig(activeChainId);
        const publicClient = createPublicClient({
          chain,
          transport: custom(window.ethereum),
        });

        const [balance, totalSupply, maxEggs, owner, symbol] = await Promise.all([
          publicClient.readContract({
            address: DEFAULT_CONTRACT_ADDRESS,
            abi: THE_EGG_ABI,
            functionName: 'balanceOf',
            args: [activeAccount],
          }),
          publicClient.readContract({
            address: DEFAULT_CONTRACT_ADDRESS,
            abi: THE_EGG_ABI,
            functionName: 'totalSupply',
          }),
          publicClient.readContract({
            address: DEFAULT_CONTRACT_ADDRESS,
            abi: THE_EGG_ABI,
            functionName: 'MAX_EGGS',
          }),
          publicClient.readContract({
            address: DEFAULT_CONTRACT_ADDRESS,
            abi: THE_EGG_ABI,
            functionName: 'owner',
          }),
          publicClient.readContract({
            address: DEFAULT_CONTRACT_ADDRESS,
            abi: THE_EGG_ABI,
            functionName: 'symbol',
          }),
        ]);

        setTokenData({
          balance,
          totalSupply,
          maxEggs,
          owner,
          symbol,
        });
      } catch (err) {
        setTokenData({
          balance: null,
          totalSupply: null,
          maxEggs: null,
          owner: null,
          symbol: 'EGG',
        });
        setError(parseContractError(err));
      } finally {
        setIsLoadingData(false);
      }
    },
    []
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

  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setChainId(null);
    setError(null);
    setTxState(INITIAL_TX_STATE);
    setTokenData({
      balance: null,
      totalSupply: null,
      maxEggs: null,
      owner: null,
      symbol: 'EGG',
    });
  }, []);

  const refreshData = useCallback(() => {
    if (account && chainId) {
      fetchContractData(account, chainId);
    }
  }, [account, chainId, fetchContractData]);

  const mintEgg = useCallback(async () => {
    if (!window.ethereum || !account || !chainId) {
      setError('Connect your MetaMask wallet before minting.');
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
      const transport = custom(window.ethereum);
      const publicClient = createPublicClient({ chain, transport });
      const walletClient = createWalletClient({
        account,
        chain,
        transport,
      });

      const { request } = await publicClient.simulateContract({
        address: DEFAULT_CONTRACT_ADDRESS,
        abi: THE_EGG_ABI,
        functionName: 'mintEgg',
        account,
      });

      const hash = await walletClient.writeContract(request);

      setTxState({
        status: 'pending',
        hash,
        blockNumber: null,
        message: 'Transaction submitted. Waiting for confirmation...',
      });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === 'success') {
        setTxState({
          status: 'confirmed',
          hash,
          blockNumber: receipt.blockNumber,
          message: 'Successfully minted 1 EGG.',
        });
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
  }, [account, chainId, fetchContractData]);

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
        setTokenData({
          balance: null,
          totalSupply: null,
          maxEggs: null,
          owner: null,
          symbol: 'EGG',
        });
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

  const formattedBalance =
    tokenData.balance !== null ? formatEther(tokenData.balance) : null;
  const formattedTotalSupply =
    tokenData.totalSupply !== null ? formatEther(tokenData.totalSupply) : null;
  const formattedMaxEggs =
    tokenData.maxEggs !== null ? formatEther(tokenData.maxEggs) : '6';

  const remainingSupply =
    tokenData.maxEggs !== null && tokenData.totalSupply !== null
      ? tokenData.maxEggs - tokenData.totalSupply
      : null;

  const formattedRemaining =
    remainingSupply !== null
      ? formatEther(remainingSupply > 0n ? remainingSupply : 0n)
      : null;

  const isOwner =
    Boolean(account && tokenData.owner) &&
    account.toLowerCase() === tokenData.owner.toLowerCase();

  return {
    hasMetaMask,
    account,
    chainId,
    chainName: getChainConfig(chainId)?.name || null,
    contractAddress: DEFAULT_CONTRACT_ADDRESS,
    isConnecting,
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
    disconnectWallet,
    refreshData,
    mintEgg,
  };
}
