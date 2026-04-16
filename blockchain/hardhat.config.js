/**
 * Hardhat Configuration
 * ---------------------
 * Networks: localhost (dev), Sepolia (ETH testnet), Amoy (Polygon testnet), Polygon (mainnet)
 * Compiler: Solidity 0.8.20 with optimizer
 */

require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// Helper to validate private key format (64-character hex string)
const isValidKey = (key) => {
  if (!key) return false;
  const cleanKey = key.startsWith("0x") ? key.slice(2) : key;
  return /^[0-9a-fA-F]{64}$/.test(cleanKey);
};

const accounts = isValidKey(process.env.PRIVATE_KEY) ? [process.env.PRIVATE_KEY] : [];

module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    hardhat: {
      chainId: 31337,
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "",
      accounts: accounts,
      chainId: 11155111,
    },
    amoy: {
      url: process.env.POLYGON_AMOY_RPC_URL || "https://rpc-amoy.polygon.technology",
      accounts: accounts,
      chainId: 80002,
    },
    polygon: {
      url: process.env.POLYGON_RPC_URL || "https://polygon-rpc.com",
      accounts: accounts,
      chainId: 137,
      gasPrice: 35000000000,
    },
  },
  paths: {
    artifacts: "./artifacts",
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
  },
};
