import { isAddress } from 'viem';
import { hardhat, sepolia } from 'viem/chains';
import THE_EGG_ABI from '../abi/THE_EGG.json';

export { THE_EGG_ABI };

/**
 * Local Ignition deployment address from ignition/deployments/chain-31337/deployed_addresses.json.
 * Only used as a default when operating on chain 31337 without VITE_CONTRACT_ADDRESS.
 */
const IGNITION_LOCAL_ADDRESS = '0x5FbDB2315678afecb367f032d93F642f64180aa3';

const ENV_CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS?.trim() || '';
const ENV_CHAIN_ID_RAW = import.meta.env.VITE_CHAIN_ID?.trim() || '';
export const RPC_URL = import.meta.env.VITE_RPC_URL?.trim() || '';
export const BLOCK_EXPLORER_URL =
  import.meta.env.VITE_BLOCK_EXPLORER_URL?.trim().replace(/\/+$/, '') || '';

export const EXPECTED_CHAIN_ID = ENV_CHAIN_ID_RAW
  ? Number(ENV_CHAIN_ID_RAW)
  : null;

export const SUPPORTED_CHAINS = {
  [hardhat.id]: hardhat,
  [sepolia.id]: sepolia,
};

export function resolveContractAddress(chainId) {
  if (ENV_CONTRACT_ADDRESS) {
    return ENV_CONTRACT_ADDRESS;
  }
  if (chainId === hardhat.id) {
    return IGNITION_LOCAL_ADDRESS;
  }
  return '';
}

export function isValidContractAddress(address) {
  return Boolean(address && isAddress(address));
}

export function isSupportedChain(chainId) {
  if (!chainId) return false;
  if (EXPECTED_CHAIN_ID) {
    return chainId === EXPECTED_CHAIN_ID;
  }
  return Boolean(SUPPORTED_CHAINS[chainId]);
}

export function getChainConfig(chainId) {
  if (!chainId) return null;
  if (SUPPORTED_CHAINS[chainId]) {
    return SUPPORTED_CHAINS[chainId];
  }
  return {
    id: chainId,
    name: `Chain ${chainId}`,
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: { default: { http: RPC_URL ? [RPC_URL] : [] } },
  };
}

export function getPreferredTargetChainId() {
  return EXPECTED_CHAIN_ID || hardhat.id;
}
