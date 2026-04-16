/**
 * Contract Constants
 * ------------------
 * Imports compiled contract ABIs from Hardhat artifacts and
 * reads deployed addresses from environment variables.
 *
 * IMPORTANT: You must compile the smart contracts before starting the frontend:
 *   cd blockchain && npm install && npx hardhat compile
 *
 * After deploying, add the addresses to client/.env:
 *   VITE_NFT_ADDRESS=0x...
 *   VITE_MARKETPLACE_ADDRESS=0x...
 */

// Import ABIs from local src/abi folder
// (Migrated from Hardhat artifacts for Vercel deployment compatibility)
import NFTArtifact from "../abi/NFT.json";
import MarketplaceArtifact from "../abi/NFTMarketplace.json";

export const NFT_ABI = NFTArtifact.abi;
export const MARKETPLACE_ABI = MarketplaceArtifact.abi;

// Contract addresses (set after deployment via .env)
export const NFT_ADDRESS = import.meta.env.VITE_NFT_ADDRESS || "";
export const MARKETPLACE_ADDRESS = import.meta.env.VITE_MARKETPLACE_ADDRESS || "";

// Network configuration
export const SEPOLIA_CHAIN_ID = "0xaa36a7"; // 11155111
export const HARDHAT_CHAIN_ID = "0x7a69"; // 31337

// IPFS Gateway
export const IPFS_GATEWAY = import.meta.env.VITE_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs/";

/**
 * Truncate an Ethereum address for display.
 * e.g., "0x1234...abcd"
 */
export const truncateAddress = (address) => {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Convert an IPFS URI to an HTTP gateway URL.
 * Handles both "ipfs://..." and raw CID formats.
 */
export const resolveIPFS = (uri) => {
  if (!uri) return "";
  if (uri.startsWith("ipfs://")) {
    return uri.replace("ipfs://", IPFS_GATEWAY);
  }
  if (uri.startsWith("http")) {
    return uri;
  }
  return `${IPFS_GATEWAY}${uri}`;
};
