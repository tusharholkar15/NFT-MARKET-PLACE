/**
 * Deploy Script
 * -------------
 * Deploys NFTMarketplace first, then NFT contract with marketplace address.
 * Outputs the deployed addresses for client .env configuration.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network localhost
 *   npx hardhat run scripts/deploy.js --network sepolia
 */

const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("═══════════════════════════════════════════");
  console.log("  MetaCanvas — Contract Deployment");
  console.log("═══════════════════════════════════════════");
  console.log(`  Deployer:  ${deployer.address}`);
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`  Balance:   ${ethers.formatEther(balance)} ETH`);
  console.log("───────────────────────────────────────────\n");

  // 1. Deploy Marketplace
  console.log("⏳ Deploying NFTMarketplace...");
  const Marketplace = await ethers.getContractFactory("NFTMarketplace");
  const marketplace = await Marketplace.deploy();
  await marketplace.waitForDeployment();
  const marketplaceAddress = await marketplace.getAddress();
  console.log(`✅ NFTMarketplace deployed to: ${marketplaceAddress}\n`);

  // 2. Deploy NFT contract (needs marketplace address)
  console.log("⏳ Deploying NFT...");
  const NFT = await ethers.getContractFactory("NFT");
  const nft = await NFT.deploy(marketplaceAddress);
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  console.log(`✅ NFT deployed to: ${nftAddress}\n`);

  // 3. Output env configuration
  console.log("═══════════════════════════════════════════");
  console.log("  Add these to client/.env:");
  console.log("═══════════════════════════════════════════");
  console.log(`VITE_NFT_ADDRESS=${nftAddress}`);
  console.log(`VITE_MARKETPLACE_ADDRESS=${marketplaceAddress}`);
  console.log("═══════════════════════════════════════════\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
