# 🎨 MetaCanvas — NFT Marketplace

A full-stack, production-ready NFT marketplace built on Ethereum. Create, buy, sell, and resell NFTs with EIP-2981 royalty support.

![Ethereum](https://img.shields.io/badge/Ethereum-3C3C3D?style=for-the-badge&logo=ethereum&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-363636?style=for-the-badge&logo=solidity&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Folder Structure](#-folder-structure)
- [Prerequisites](#-prerequisites)
- [Setup Instructions](#-setup-instructions)
- [Running Locally](#-running-locally)
- [Smart Contract Deployment](#-smart-contract-deployment)
- [Environment Variables](#-environment-variables)
- [Deployment](#-deployment)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Wallet Connection** | MetaMask integration with auto-connect and network switching |
| **NFT Minting** | Upload to IPFS, mint ERC-721 tokens with custom royalties |
| **Marketplace** | Browse, search, filter, and sort listed NFTs |
| **Buy & Sell** | Purchase NFTs with ETH, automatic ownership transfer |
| **Resell** | Relist owned NFTs at a new price |
| **Royalties** | EIP-2981 royalty distribution on secondary sales (up to 10%) |
| **My Collection** | View purchased NFTs with resell option |
| **My Listings** | Track active listings with stats |
| **Dark Theme** | Premium glassmorphism UI with animations |
| **Responsive** | Works on desktop, tablet, and mobile |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS 3, React Router 6, ethers.js 5 |
| Backend | Node.js, Express.js |
| Blockchain | Solidity 0.8.20, Hardhat, OpenZeppelin 4.9 |
| Storage | IPFS via Pinata |
| Wallet | MetaMask |
| Network | Sepolia Testnet / Hardhat Local |

---

## 📁 Folder Structure

```
NFT-market-place/
├── blockchain/                # Smart contracts (Hardhat)
│   ├── contracts/
│   │   ├── NFT.sol            # ERC-721 + EIP-2981
│   │   └── NFTMarketplace.sol # Marketplace logic
│   ├── scripts/deploy.js      # Deployment script
│   ├── test/marketplace.test.js
│   └── hardhat.config.js
│
├── server/                    # Express backend
│   ├── routes/pinata.js       # IPFS upload endpoints
│   ├── middleware/errorHandler.js
│   └── index.js
│
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/        # Navbar, NFTCard, Loader, Footer
│   │   ├── context/           # Web3Context (wallet + contracts)
│   │   ├── pages/             # Home, CreateNFT, NFTDetail, MyNFTs, MyListings
│   │   └── utils/             # Constants, Pinata helpers
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## 📦 Prerequisites

Before you begin, ensure you have:

1. **Node.js** v18+ and npm — [Download](https://nodejs.org/)
2. **MetaMask** browser extension — [Install](https://metamask.io/)
3. **Pinata Account** (free) — [Sign up](https://www.pinata.cloud/)
4. **(Optional)** Alchemy or Infura account for Sepolia RPC — [Alchemy](https://www.alchemy.com/)

---

## 🚀 Setup Instructions

### Step 1: Clone & Install Dependencies

```bash
# Clone the repository
cd NFT-market-place

# Install blockchain dependencies
cd blockchain
npm install

# Install server dependencies
cd ../server
npm install

# Install client dependencies
cd ../client
npm install
```

### Step 2: Configure Environment Variables

```bash
# Blockchain
cp blockchain/.env.example blockchain/.env
# Edit blockchain/.env with your Sepolia RPC URL and private key

# Server
cp server/.env.example server/.env
# Edit server/.env with your Pinata API key and secret

# Client
cp client/.env.example client/.env
# Contract addresses will be added after deployment
```

### Step 3: Compile Smart Contracts

```bash
cd blockchain
npx hardhat compile
```

### Step 4: Run Tests

```bash
cd blockchain
npx hardhat test
```

---

## 🏃 Running Locally

You need **4 terminal windows**:

### Terminal 1: Start Hardhat Local Node

```bash
cd blockchain
npx hardhat node
```

This starts a local Ethereum node on `http://localhost:8545` with test accounts.

### Terminal 2: Deploy Contracts

```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```

This outputs the contract addresses. Copy them to `client/.env`:

```env
VITE_NFT_ADDRESS=0x5FbDB2...
VITE_MARKETPLACE_ADDRESS=0xe7f17...
```

### Terminal 3: Start Backend Server

```bash
cd server
npm run dev
```

Server runs on `http://localhost:5000`.

### Terminal 4: Start Frontend

```bash
cd client
npm run dev
```

Frontend runs on `http://localhost:3000`.

### Configure MetaMask for Local Development

1. Open MetaMask → Settings → Networks → Add Network
2. Add a new network:
   - **Network Name**: Hardhat Local
   - **RPC URL**: `http://localhost:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: ETH
3. Import a test account:
   - Copy a private key from the Hardhat node output (Terminal 1)
   - MetaMask → Import Account → Paste private key

---

## 🔗 Smart Contract Deployment

### Deploy to Sepolia Testnet

1. Get Sepolia ETH from a faucet: [sepoliafaucet.com](https://sepoliafaucet.com/)

2. Configure `blockchain/.env`:
   ```env
   SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
   PRIVATE_KEY=your_wallet_private_key
   ```

3. Deploy:
   ```bash
   cd blockchain
   npx hardhat run scripts/deploy.js --network sepolia
   ```

4. Update `client/.env` with the deployed addresses.

### Contract Functions

| Function | Description |
|----------|-------------|
| `mintToken(uri, royaltyFee)` | Mint NFT with metadata URI and royalty (basis points) |
| `createMarketItem(nft, tokenId, price)` | List NFT for sale (requires listing fee) |
| `buyMarketItem(nft, itemId)` | Purchase listed NFT |
| `resellToken(itemId, price)` | Relist owned NFT |
| `fetchMarketItems()` | Get all unsold listings |
| `fetchMyNFTs()` | Get caller's purchased NFTs |
| `fetchMyListedItems()` | Get caller's active listings |

---

## 🔐 Environment Variables

### blockchain/.env

| Variable | Description |
|----------|-------------|
| `SEPOLIA_RPC_URL` | Sepolia RPC endpoint (Alchemy/Infura) |
| `PRIVATE_KEY` | Deployer wallet private key |

### server/.env

| Variable | Description |
|----------|-------------|
| `PINATA_API_KEY` | Pinata API key |
| `PINATA_SECRET_KEY` | Pinata secret key |
| `PORT` | Server port (default: 5000) |
| `CLIENT_URL` | Frontend URL for CORS |

### client/.env

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |
| `VITE_NFT_ADDRESS` | Deployed NFT contract address |
| `VITE_MARKETPLACE_ADDRESS` | Deployed Marketplace contract address |

---

## 🚢 Deployment

### Frontend (Vercel)

1. Push to GitHub
2. Connect repo to [Vercel](https://vercel.com)
3. Set root directory to `client`
4. Add environment variables in Vercel dashboard
5. Deploy

### Backend (Render)

1. Connect repo to [Render](https://render.com)
2. Create a Web Service
3. Set root directory to `server`
4. Build command: `npm install`
5. Start command: `node index.js`
6. Add environment variables

### Smart Contracts

Deploy to Sepolia (see [deployment section](#deploy-to-sepolia-testnet) above).

---

## 📜 License

MIT License — feel free to use this project for learning and building.
