/**
 * Web3Context
 * -----------
 * React context that manages MetaMask wallet connection,
 * ethers.js provider/signer, and smart contract instances.
 *
 * Provides:
 *   - account (connected wallet address)
 *   - provider, signer (ethers.js)
 *   - nftContract, marketplaceContract (contract instances)
 *   - connectWallet() / disconnectWallet()
 *   - isConnecting, isConnected flags
 *   - networkError state
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { NFT_ADDRESS, MARKETPLACE_ADDRESS, NFT_ABI, MARKETPLACE_ABI } from "../utils/constants";

// Sepolia chain ID
const REQUIRED_CHAIN_ID = import.meta.env.VITE_CHAIN_ID || "0xaa36a7"; // Default to Sepolia if not set
const REQUIRED_CHAIN_NAME = "Sepolia";

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) throw new Error("useWeb3 must be used within a Web3Provider");
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState("");
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [nftContract, setNftContract] = useState(null);
  const [marketplaceContract, setMarketplaceContract] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [networkError, setNetworkError] = useState("");
  const [pendingTransactions, setPendingTransactions] = useState([]);

  /**
   * Initialize contract instances with the current signer.
   */
  const initContracts = useCallback((signerInstance) => {
    if (!NFT_ADDRESS || !MARKETPLACE_ADDRESS) {
      console.warn("Contract addresses not configured. Deploy contracts and update .env");
      return;
    }

    try {
      const nft = new ethers.Contract(NFT_ADDRESS, NFT_ABI, signerInstance);
      const marketplace = new ethers.Contract(MARKETPLACE_ADDRESS, MARKETPLACE_ABI, signerInstance);
      setNftContract(nft);
      setMarketplaceContract(marketplace);
    } catch (err) {
      console.error("Failed to initialize contracts:", err);
    }
  }, []);

  /**
   * Check if the wallet is on the correct network (Sepolia).
   * Prompts to switch if not.
   */
  const checkNetwork = useCallback(async () => {
    if (!window.ethereum) return false;

    try {
      const chainId = await window.ethereum.request({ method: "eth_chainId" });

      // Accept Sepolia, Polygon Mainnet (0x89), and Hardhat local network (0x7a69)
      const validChains = [REQUIRED_CHAIN_ID, "0x89", "0x7a69"]; // Sepolia, Polygon, Hardhat
      if (validChains.includes(chainId)) {
        setNetworkError("");
        return true;
      }

      // Prompt user to switch to the required chain (Sepolia by default)
      setNetworkError(`Please switch to ${REQUIRED_CHAIN_NAME} network`);

      // Attempt to switch to the required chain ID
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: REQUIRED_CHAIN_ID }],
        });
        setNetworkError("");
        return true;
      } catch (switchError) {
        // If the chain is not added, add it (only for Sepolia configuration)
        if (switchError.code === 4902) {
          try {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: REQUIRED_CHAIN_ID,
                  chainName: "Sepolia Testnet",
                  nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
                  rpcUrls: ["https://rpc.sepolia.org"],
                  blockExplorerUrls: ["https://sepolia.etherscan.io"],
                },
              ],
            });
            setNetworkError("");
            return true;
          } catch {
            toast.error("Failed to add Sepolia network");
          }
        }
        return false;
      }
    } catch {
      return false;
    }
  }, []);

  /**
   * Connect wallet via MetaMask.
   */
  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      toast.error("MetaMask is not installed. Please install it to continue.");
      window.open("https://metamask.io/download/", "_blank");
      return;
    }

    setIsConnecting(true);

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts.length === 0) {
        toast.error("No accounts found. Please unlock MetaMask.");
        setIsConnecting(false);
        return;
      }

      // Check network
      await checkNetwork();

      // Initialize provider and signer
      const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
      const web3Signer = web3Provider.getSigner();
      const address = await web3Signer.getAddress();

      setProvider(web3Provider);
      setSigner(web3Signer);
      setAccount(address);
      setIsConnected(true);

      // Initialize contracts
      initContracts(web3Signer);

      toast.success(
        `Connected: ${address.slice(0, 6)}...${address.slice(-4)}`
      );
    } catch (error) {
      console.error("Wallet connection failed:", error);
      if (error.code === 4001) {
        toast.error("Connection rejected by user");
      } else {
        toast.error("Failed to connect wallet");
      }
    } finally {
      setIsConnecting(false);
    }
  }, [checkNetwork, initContracts]);

  /**
   * Disconnect wallet (client-side only — MetaMask doesn't support true disconnect).
   */
  const disconnectWallet = useCallback(() => {
    setAccount("");
    setProvider(null);
    setSigner(null);
    setNftContract(null);
    setMarketplaceContract(null);
    setIsConnected(false);
    setNetworkError("");
    toast.success("Wallet disconnected");
  }, []);

  /**
   * Auto-connect if wallet was previously connected.
   */
  useEffect(() => {
    const checkConnection = async () => {
      if (!window.ethereum) return;

      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });

        if (accounts.length > 0) {
          const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
          const web3Signer = web3Provider.getSigner();
          const address = await web3Signer.getAddress();

          setProvider(web3Provider);
          setSigner(web3Signer);
          setAccount(address);
          setIsConnected(true);
          initContracts(web3Signer);
          await checkNetwork();
        }
      } catch (err) {
        console.error("Auto-connect check failed:", err);
      }
    };

    checkConnection();
  }, [initContracts, checkNetwork]);

  /**
   * Listen for MetaMask account and chain changes.
   */
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else {
        const web3Provider = new ethers.providers.Web3Provider(window.ethereum);
        const web3Signer = web3Provider.getSigner();
        const address = await web3Signer.getAddress();

        setProvider(web3Provider);
        setSigner(web3Signer);
        setAccount(address);
        setIsConnected(true);
        initContracts(web3Signer);

        toast.success(`Switched to ${address.slice(0, 6)}...${address.slice(-4)}`);
      }
    };

    const handleChainChanged = () => {
      // Reload on chain change (recommended by MetaMask docs)
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [disconnectWallet, initContracts]);

  const addPendingTx = (hash) => {
    setPendingTransactions((prev) => [...prev, hash]);
  };

  const removePendingTx = (hash) => {
    setPendingTransactions((prev) => prev.filter((h) => h !== hash));
  };

  const value = {
    account,
    provider,
    signer,
    nftContract,
    marketplaceContract,
    isConnecting,
    isConnected,
    networkError,
    pendingTransactions,
    addPendingTx,
    removePendingTx,
    connectWallet,
    disconnectWallet,
  };

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>;
};

export default Web3Context;
