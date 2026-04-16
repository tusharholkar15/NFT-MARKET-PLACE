/**
 * NFT Marketplace — Test Suite
 * ----------------------------
 * Tests minting, listing, buying, reselling, royalties,
 * and all view functions for the marketplace contracts.
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFT Marketplace", function () {
  let marketplace, nft;
  let owner, seller, buyer, royaltyReceiver;
  let marketplaceAddress, nftAddress;
  let listingPrice;

  beforeEach(async function () {
    [owner, seller, buyer, royaltyReceiver] = await ethers.getSigners();

    // Deploy Marketplace
    const Marketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await Marketplace.deploy();
    await marketplace.waitForDeployment();
    marketplaceAddress = await marketplace.getAddress();

    // Deploy NFT with marketplace address
    const NFT = await ethers.getContractFactory("NFT");
    nft = await NFT.deploy(marketplaceAddress);
    await nft.waitForDeployment();
    nftAddress = await nft.getAddress();

    listingPrice = await marketplace.getListingPrice();
  });

  // ─── Minting ───────────────────────────────────────

  describe("Minting", function () {
    it("Should mint a new NFT with correct URI", async function () {
      const tokenURI = "https://ipfs.io/ipfs/QmTest1";
      await nft.connect(seller).mintToken(tokenURI, 250); // 2.5% royalty

      expect(await nft.ownerOf(1)).to.equal(seller.address);
      expect(await nft.tokenURI(1)).to.equal(tokenURI);
    });

    it("Should set correct royalty info", async function () {
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 500); // 5%

      const salePrice = ethers.parseEther("1");
      const [receiver, amount] = await nft.royaltyInfo(1, salePrice);

      expect(receiver).to.equal(seller.address);
      expect(amount).to.equal(ethers.parseEther("0.05")); // 5% of 1 ETH
    });

    it("Should reject royalty fee above 10%", async function () {
      await expect(
        nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 1100) // 11%
      ).to.be.revertedWith("Royalty fee cannot exceed 10%");
    });

    it("Should increment token IDs", async function () {
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 250);
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest2", 250);

      expect(await nft.getCurrentTokenId()).to.equal(2);
    });
  });

  // ─── Listing ───────────────────────────────────────

  describe("Listing", function () {
    beforeEach(async function () {
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 250);
    });

    it("Should list an NFT on the marketplace", async function () {
      const price = ethers.parseEther("1");
      await marketplace
        .connect(seller)
        .createMarketItem(nftAddress, 1, price, false, 0, { value: listingPrice });

      // NFT should now be held by marketplace
      expect(await nft.ownerOf(1)).to.equal(marketplaceAddress);

      // Verify market item
      const items = await marketplace.fetchMarketItems();
      expect(items.length).to.equal(1);
      expect(items[0].tokenId).to.equal(1);
      expect(items[0].price).to.equal(price);
      expect(items[0].seller).to.equal(seller.address);
      expect(items[0].sold).to.equal(false);
    });

    it("Should reject listing with zero price", async function () {
      await expect(
        marketplace
          .connect(seller)
          .createMarketItem(nftAddress, 1, 0, false, 0, { value: listingPrice })
      ).to.be.revertedWith("Price must be at least 1 wei");
    });

    it("Should reject listing without listing fee", async function () {
      await expect(
        marketplace
          .connect(seller)
          .createMarketItem(nftAddress, 1, ethers.parseEther("1"), false, 0, { value: 0 })
      ).to.be.revertedWith("Must pay the listing fee");
    });
  });

  // ─── Buying ────────────────────────────────────────

  describe("Buying", function () {
    const price = ethers.parseEther("1");

    beforeEach(async function () {
      // Mint and list
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 250);
      await marketplace
        .connect(seller)
        .createMarketItem(nftAddress, 1, price, false, 0, { value: listingPrice });
    });

    it("Should allow buying a listed NFT", async function () {
      await marketplace
        .connect(buyer)
        .buyMarketItem(nftAddress, 1, { value: price });

      // NFT should now belong to buyer
      expect(await nft.ownerOf(1)).to.equal(buyer.address);

      // Item should be marked as sold
      const myNFTs = await marketplace.connect(buyer).fetchMyNFTs();
      expect(myNFTs.length).to.equal(1);
      expect(myNFTs[0].owner).to.equal(buyer.address);
      expect(myNFTs[0].sold).to.equal(true);
    });

    it("Should reject purchase with wrong price", async function () {
      await expect(
        marketplace
          .connect(buyer)
          .buyMarketItem(nftAddress, 1, { value: ethers.parseEther("0.5") })
      ).to.be.revertedWith("Please submit the exact asking price");
    });

    it("Should prevent seller from buying own item", async function () {
      await expect(
        marketplace
          .connect(seller)
          .buyMarketItem(nftAddress, 1, { value: price })
      ).to.be.revertedWith("Seller cannot buy their own item");
    });

    it("Should distribute royalties on purchase", async function () {
      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);

      await marketplace
        .connect(buyer)
        .buyMarketItem(nftAddress, 1, { value: price });

      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);

      // Seller gets price (first sale — royalty goes to seller who is also creator)
      // On first sale, creator = seller, so no royalty deduction
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
    });
  });

  // ─── Reselling ─────────────────────────────────────

  describe("Reselling", function () {
    const originalPrice = ethers.parseEther("1");
    const resellPrice = ethers.parseEther("2");

    beforeEach(async function () {
      // Mint → List → Buy
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/QmTest1", 250);
      await marketplace
        .connect(seller)
        .createMarketItem(nftAddress, 1, originalPrice, false, 0, { value: listingPrice });
      await marketplace
        .connect(buyer)
        .buyMarketItem(nftAddress, 1, { value: originalPrice });
    });

    it("Should allow owner to resell NFT", async function () {
      // Buyer approves marketplace and resells
      await nft.connect(buyer).setApprovalForAll(marketplaceAddress, true);
      await marketplace
        .connect(buyer)
        .resellToken(1, resellPrice, { value: listingPrice });

      // NFT should be back in marketplace
      expect(await nft.ownerOf(1)).to.equal(marketplaceAddress);

      // Should appear in market items
      const items = await marketplace.fetchMarketItems();
      expect(items.length).to.equal(1);
      expect(items[0].price).to.equal(resellPrice);
      expect(items[0].seller).to.equal(buyer.address);
    });

    it("Should reject resell from non-owner", async function () {
      await expect(
        marketplace
          .connect(seller)
          .resellToken(1, resellPrice, { value: listingPrice })
      ).to.be.revertedWith("Only the item owner can resell");
    });
  });

  // ─── View Functions ────────────────────────────────

  describe("View Functions", function () {
    beforeEach(async function () {
      // Create 3 NFTs, list all, buy 1
      for (let i = 1; i <= 3; i++) {
        await nft
          .connect(seller)
          .mintToken(`https://ipfs.io/ipfs/QmTest${i}`, 250);
        await marketplace
          .connect(seller)
          .createMarketItem(nftAddress, i, ethers.parseEther(`${i}`), false, 0, {
            value: listingPrice,
          });
      }
      // Buyer purchases item 2
      await marketplace
        .connect(buyer)
        .buyMarketItem(nftAddress, 2, { value: ethers.parseEther("2") });
    });

    it("fetchMarketItems should return unsold items", async function () {
      const items = await marketplace.fetchMarketItems();
      expect(items.length).to.equal(2); // Items 1 and 3
    });

    it("fetchMyNFTs should return buyer's purchased items", async function () {
      const items = await marketplace.connect(buyer).fetchMyNFTs();
      expect(items.length).to.equal(1);
      expect(items[0].tokenId).to.equal(2);
    });

    it("fetchMyListedItems should return seller's active listings", async function () {
      const items = await marketplace.connect(seller).fetchMyListedItems();
      expect(items.length).to.equal(2); // Items 1 and 3 (item 2 is sold)
    });

    it("getMarketItem should return correct item", async function () {
      const item = await marketplace.getMarketItem(1);
      expect(item.tokenId).to.equal(1);
      expect(item.price).to.equal(ethers.parseEther("1"));
    });
  });

  // ─── Bidding & Auctions ────────────────────────────

  describe("Bidding & Auctions", function () {
    const reservePrice = ethers.parseEther("1");
    const duration = 3600; // 1 hour

    beforeEach(async function () {
      await nft.connect(seller).mintToken("https://ipfs.io/ipfs/Auction1", 250);
      await marketplace
        .connect(seller)
        .createMarketItem(nftAddress, 1, reservePrice, true, duration, { value: listingPrice });
    });

    it("Should allow placing a valid bid", async function () {
      await marketplace.connect(buyer).placeBid(1, { value: reservePrice });
      const item = await marketplace.getMarketItem(1);
      expect(item.highestBidder).to.equal(buyer.address);
      expect(item.highestBid).to.equal(reservePrice);
    });

    it("Should enforce 5% minimum increment", async function () {
      await marketplace.connect(buyer).placeBid(1, { value: reservePrice });
      
      // Try to bid only 2% more
      const lowBid = (reservePrice * BigInt(102)) / BigInt(100);
      await expect(
        marketplace.connect(owner).placeBid(1, { value: lowBid })
      ).to.be.revertedWith("Bid too low: must be at least 5% higher than highest bid");

      // Valid 5% bid
      const validBid = (reservePrice * BigInt(105)) / BigInt(100);
      await marketplace.connect(owner).placeBid(1, { value: validBid });
      const item = await marketplace.getMarketItem(1);
      expect(item.highestBidder).to.equal(owner.address);
    });

    it("Should refund previous bidder when outbid", async function () {
      await marketplace.connect(buyer).placeBid(1, { value: reservePrice });
      
      const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);
      
      const higherBid = ethers.parseEther("1.1");
      await marketplace.connect(owner).placeBid(1, { value: higherBid });

      const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
      expect(buyerBalanceAfter).to.equal(buyerBalanceBefore + reservePrice);
    });

    it("Should allow seller to cancel auction with no bids", async function () {
      await marketplace.connect(seller).cancelAuction(1);
      expect(await nft.ownerOf(1)).to.equal(seller.address);
      const item = await marketplace.getMarketItem(1);
      expect(item.sold).to.equal(true);
    });

    it("Should prevent cancellation if bids exist", async function () {
      await marketplace.connect(buyer).placeBid(1, { value: reservePrice });
      await expect(
        marketplace.connect(seller).cancelAuction(1)
      ).to.be.revertedWith("Cannot cancel: bids have been placed");
    });

    it("Should allow ending auction and distributing funds", async function () {
      await marketplace.connect(buyer).placeBid(1, { value: reservePrice });

      // Fast forward time
      await ethers.provider.send("evm_increaseTime", [duration + 1]);
      await ethers.provider.send("evm_mine");

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      await marketplace.endAuction(nftAddress, 1);
      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);

      expect(await nft.ownerOf(1)).to.equal(buyer.address);
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
    });
  });
});
