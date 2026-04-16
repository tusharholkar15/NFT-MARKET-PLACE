// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/interfaces/IERC2981.sol";

/**
 * @title NFTMarketplace
 * @dev Decentralized marketplace for listing, buying, and reselling ERC-721 NFTs.
 *      Supports EIP-2981 royalty distribution on secondary sales.
 *      Supports both fixed-price sales and timed auctions with 5% minimum bid increments.
 *
 *      Security:
 *      - ReentrancyGuard on all state-changing functions
 *      - Ownable for admin operations (listing fee, pause)
 *      - Pausable for emergency stop capability
 *      - Uses .call() instead of .transfer() for ETH sends (supports smart contract wallets)
 *
 *      Flow:
 *      1. Seller mints NFT via NFT contract
 *      2. Seller calls createMarketItem() to list (pays listing fee, NFT transfers to marketplace)
 *      3. Buyer calls buyMarketItem() or placeBid() depending on listing type
 *      4. New owner can resell via resellToken()
 */
contract NFTMarketplace is ReentrancyGuard, Ownable, Pausable {

    uint256 private _itemIds;    // Total items ever created
    uint256 private _itemsSold;  // Total items currently sold

    /// @notice Fee required to list an NFT (paid by seller)
    uint256 public listingPrice = 0.025 ether;

    /// @notice Represents a single marketplace listing
    struct MarketItem {
        uint256 itemId;
        address nftContract;
        uint256 tokenId;
        address payable seller;
        address payable owner;
        uint256 price; // Reserve price for auctions, fixed price for others
        bool sold;
        // Auction fields
        bool isAuction;
        uint256 auctionEndTime;
        address payable highestBidder;
        uint256 highestBid;
    }

    /// @notice itemId => MarketItem
    mapping(uint256 => MarketItem) private idToMarketItem;

    /// @notice Emitted when a new market item is created
    event MarketItemCreated(
        uint256 indexed itemId,
        address indexed nftContract,
        uint256 indexed tokenId,
        address seller,
        address owner,
        uint256 price,
        bool sold
    );

    /// @notice Emitted when a market item is sold
    event MarketItemSold(
        uint256 indexed itemId,
        address indexed nftContract,
        uint256 indexed tokenId,
        address seller,
        address buyer,
        uint256 price
    );

    /// @notice Emitted when a bid is placed
    event BidPlaced(
        uint256 indexed itemId,
        address indexed bidder,
        uint256 amount
    );

    /// @notice Emitted when an auction is successfully settled
    event AuctionEnded(
        uint256 indexed itemId,
        address winner,
        uint256 amount
    );

    /// @notice Emitted when an unsold auction is cancelled
    event AuctionCancelled(
        uint256 indexed itemId,
        address seller
    );

    constructor() Ownable() {
        // Ownable sets msg.sender as the owner automatically
    }

    // ──────────────────────────────────────────────
    //  Admin Functions
    // ──────────────────────────────────────────────

    /**
     * @notice Returns the current listing fee.
     */
    function getListingPrice() public view returns (uint256) {
        return listingPrice;
    }

    /**
     * @notice Update the listing fee (only marketplace owner).
     * @param _listingPrice New listing fee in wei.
     */
    function updateListingPrice(uint256 _listingPrice) public onlyOwner {
        listingPrice = _listingPrice;
    }

    /**
     * @notice Pause all marketplace operations (emergency stop).
     */
    function pause() public onlyOwner {
        _pause();
    }

    /**
     * @notice Resume marketplace operations.
     */
    function unpause() public onlyOwner {
        _unpause();
    }

    // ──────────────────────────────────────────────
    //  Core Marketplace Functions
    // ──────────────────────────────────────────────

    /**
     * @notice List an NFT for sale on the marketplace.
     * @dev Transfers the NFT from seller to this contract. Seller must have
     *      approved this contract beforehand (done automatically in NFT.mintToken).
     * @param nftContract Address of the ERC-721 contract.
     * @param tokenId     Token ID to list.
     * @param price       Sale price or reserve price in wei.
     * @param isAuction   True if this is a timed auction.
     * @param duration    Auction duration in seconds (ignored if not an auction).
     */
    function createMarketItem(
        address nftContract,
        uint256 tokenId,
        uint256 price,
        bool isAuction,
        uint256 duration
    ) public payable nonReentrant whenNotPaused {
        require(price > 0, "Price must be at least 1 wei");
        require(msg.value == listingPrice, "Must pay the listing fee");

        _itemIds++;
        uint256 itemId = _itemIds;

        uint256 auctionEnd = isAuction ? block.timestamp + duration : 0;

        idToMarketItem[itemId] = MarketItem(
            itemId,
            nftContract,
            tokenId,
            payable(msg.sender),   // seller
            payable(address(0)),   // no owner yet (item is on sale)
            price,
            false,
            isAuction,
            auctionEnd,
            payable(address(0)),
            0
        );

        // Transfer NFT from seller to marketplace
        IERC721(nftContract).transferFrom(msg.sender, address(this), tokenId);

        emit MarketItemCreated(
            itemId,
            nftContract,
            tokenId,
            msg.sender,
            address(0),
            price,
            false
        );
    }

    /**
     * @notice Place a bid on an active auction.
     * @dev Bid must be at least 5% higher than the current highest bid.
     *      Funds are escrowed in the contract. Previous bidder is refunded.
     * @param itemId Market item ID.
     */
    function placeBid(uint256 itemId) public payable nonReentrant whenNotPaused {
        MarketItem storage item = idToMarketItem[itemId];
        require(item.isAuction, "This item is not an auction");
        require(block.timestamp < item.auctionEndTime, "Auction has ended");
        require(msg.sender != item.seller, "Seller cannot bid");

        uint256 minIncrement = 105; // 5% increase
        uint256 requiredBid;
        
        if (item.highestBidder == address(0)) {
            requiredBid = item.price; // Starting price
        } else {
            requiredBid = (item.highestBid * minIncrement) / 100;
        }

        require(msg.value >= requiredBid, "Bid too low: must be at least 5% higher than highest bid");

        // Refund previous bidder using .call() for compatibility with smart contract wallets
        if (item.highestBidder != address(0)) {
            (bool refundSuccess, ) = item.highestBidder.call{value: item.highestBid}("");
            require(refundSuccess, "Refund to previous bidder failed");
        }

        item.highestBidder = payable(msg.sender);
        item.highestBid = msg.value;

        emit BidPlaced(itemId, msg.sender, msg.value);
    }

    /**
     * @notice Finalize an auction after it ends.
     * @dev Distributes royalties, pays seller, and transfers NFT to winner.
     * @param nftContract Address of the ERC-721 contract.
     * @param itemId      Market item ID.
     */
    function endAuction(
        address nftContract,
        uint256 itemId
    ) public nonReentrant {
        MarketItem storage item = idToMarketItem[itemId];
        require(item.isAuction, "Not an auction");
        require(block.timestamp >= item.auctionEndTime, "Auction still ongoing");
        require(!item.sold, "Item already settled");
        require(item.highestBidder != address(0), "No bids: Use cancelAuction instead");

        uint256 amount = item.highestBid;
        uint256 tokenId = item.tokenId;

        // --- Royalty distribution (EIP-2981) ---
        uint256 sellerProceeds = amount;

        try IERC2981(nftContract).royaltyInfo(tokenId, amount) returns (
            address royaltyReceiver,
            uint256 royaltyAmount
        ) {
            if (
                royaltyAmount > 0 &&
                royaltyReceiver != address(0) &&
                royaltyReceiver != item.seller
            ) {
                (bool royaltySuccess, ) = payable(royaltyReceiver).call{value: royaltyAmount}("");
                require(royaltySuccess, "Royalty payment failed");
                sellerProceeds -= royaltyAmount;
            }
        } catch {}

        // Pay the seller
        (bool sellerSuccess, ) = item.seller.call{value: sellerProceeds}("");
        require(sellerSuccess, "Seller payment failed");

        // Transfer NFT to winner
        IERC721(nftContract).transferFrom(address(this), item.highestBidder, tokenId);

        // Update state
        item.owner = item.highestBidder;
        item.sold = true;
        _itemsSold++;

        // Pay listing fee to marketplace owner
        (bool ownerSuccess, ) = payable(owner()).call{value: listingPrice}("");
        require(ownerSuccess, "Owner fee payment failed");

        emit AuctionEnded(itemId, item.highestBidder, amount);
        emit MarketItemSold(itemId, nftContract, tokenId, item.seller, item.highestBidder, amount);
    }

    /**
     * @notice Cancel an auction with no bids to retrieve the NFT.
     * @param itemId Market item ID.
     */
    function cancelAuction(uint256 itemId) public nonReentrant {
        MarketItem storage item = idToMarketItem[itemId];
        require(item.isAuction, "Not an auction");
        require(msg.sender == item.seller, "Only seller can cancel");
        require(item.highestBidder == address(0), "Cannot cancel: bids have been placed");

        // Transfer NFT back to seller
        IERC721(item.nftContract).transferFrom(address(this), item.seller, item.tokenId);

        // Mark as sold/removed to prevent further bids (effectively cancelling)
        item.sold = true; 
        item.owner = item.seller; // Just for state consistency
        _itemsSold++;

        emit AuctionCancelled(itemId, item.seller);
    }

    /**
     * @notice Purchase a listed fixed-price NFT.
     * @dev Distributes royalties via EIP-2981 if supported, transfers remaining
     *      funds to seller, listing fee to marketplace owner, and NFT to buyer.
     * @param nftContract Address of the ERC-721 contract.
     * @param itemId      Market item ID to purchase.
     */
    function buyMarketItem(
        address nftContract,
        uint256 itemId
    ) public payable nonReentrant whenNotPaused {
        MarketItem storage item = idToMarketItem[itemId];
        require(!item.isAuction, "Item is an auction: use placeBid instead");
        uint256 price = item.price;
        uint256 tokenId = item.tokenId;

        require(msg.value == price, "Please submit the exact asking price");
        require(!item.sold, "Item has already been sold");
        require(item.seller != msg.sender, "Seller cannot buy their own item");

        // --- Royalty distribution (EIP-2981) ---
        uint256 sellerProceeds = msg.value;

        try IERC2981(nftContract).royaltyInfo(tokenId, price) returns (
            address royaltyReceiver,
            uint256 royaltyAmount
        ) {
            if (
                royaltyAmount > 0 &&
                royaltyReceiver != address(0) &&
                royaltyReceiver != item.seller  // Don't pay royalty to self
            ) {
                (bool royaltySuccess, ) = payable(royaltyReceiver).call{value: royaltyAmount}("");
                require(royaltySuccess, "Royalty payment failed");
                sellerProceeds -= royaltyAmount;
            }
        } catch {
            // NFT does not support EIP-2981 — no royalty deducted
        }

        // Pay the seller
        (bool sellerSuccess, ) = item.seller.call{value: sellerProceeds}("");
        require(sellerSuccess, "Seller payment failed");

        // Transfer NFT to buyer
        IERC721(nftContract).transferFrom(address(this), msg.sender, tokenId);

        // Update state
        item.owner = payable(msg.sender);
        item.sold = true;
        _itemsSold++;

        // Pay listing fee to marketplace owner
        (bool ownerSuccess, ) = payable(owner()).call{value: listingPrice}("");
        require(ownerSuccess, "Owner fee payment failed");

        emit MarketItemSold(itemId, nftContract, tokenId, item.seller, msg.sender, price);
    }

    /**
     * @notice Resell a previously purchased NFT.
     * @dev Caller must approve this contract before calling (setApprovalForAll).
     * @param itemId Market item ID to resell.
     * @param price  New sale price in wei.
     */
    function resellToken(uint256 itemId, uint256 price) public payable nonReentrant whenNotPaused {
        MarketItem storage item = idToMarketItem[itemId];

        require(item.owner == msg.sender, "Only the item owner can resell");
        require(msg.value == listingPrice, "Must pay the listing fee");
        require(price > 0, "Price must be at least 1 wei");

        // Transfer NFT back to marketplace
        IERC721(item.nftContract).transferFrom(msg.sender, address(this), item.tokenId);

        // Update listing
        item.sold = false;
        item.price = price;
        item.seller = payable(msg.sender);
        item.owner = payable(address(0));
        _itemsSold--;
        
        // Ensure resell defaults to fixed price
        item.isAuction = false;
        item.auctionEndTime = 0;
        item.highestBidder = payable(address(0));
        item.highestBid = 0;
    }

    // ──────────────────────────────────────────────
    //  View Functions
    // ──────────────────────────────────────────────

    /**
     * @notice Returns all unsold market items.
     */
    function fetchMarketItems() public view returns (MarketItem[] memory) {
        uint256 totalItems = _itemIds;
        uint256 unsoldCount = totalItems - _itemsSold;
        uint256 idx = 0;

        MarketItem[] memory items = new MarketItem[](unsoldCount);
        for (uint256 i = 1; i <= totalItems; i++) {
            if (idToMarketItem[i].owner == address(0)) {
                items[idx] = idToMarketItem[i];
                idx++;
            }
        }
        return items;
    }

    /**
     * @notice Returns NFTs owned by the caller (purchased, not currently listed).
     */
    function fetchMyNFTs() public view returns (MarketItem[] memory) {
        uint256 totalItems = _itemIds;
        uint256 count = 0;

        for (uint256 i = 1; i <= totalItems; i++) {
            if (idToMarketItem[i].owner == msg.sender) {
                count++;
            }
        }

        MarketItem[] memory items = new MarketItem[](count);
        uint256 idx = 0;
        for (uint256 i = 1; i <= totalItems; i++) {
            if (idToMarketItem[i].owner == msg.sender) {
                items[idx] = idToMarketItem[i];
                idx++;
            }
        }
        return items;
    }

    /**
     * @notice Returns NFTs listed by the caller (items they are selling).
     */
    function fetchMyListedItems() public view returns (MarketItem[] memory) {
        uint256 totalItems = _itemIds;
        uint256 count = 0;

        for (uint256 i = 1; i <= totalItems; i++) {
            if (idToMarketItem[i].seller == msg.sender && !idToMarketItem[i].sold) {
                count++;
            }
        }

        MarketItem[] memory items = new MarketItem[](count);
        uint256 idx = 0;
        for (uint256 i = 1; i <= totalItems; i++) {
            if (idToMarketItem[i].seller == msg.sender && !idToMarketItem[i].sold) {
                items[idx] = idToMarketItem[i];
                idx++;
            }
        }
        return items;
    }

    /**
     * @notice Returns a single market item by ID.
     */
    function getMarketItem(uint256 itemId) public view returns (MarketItem memory) {
        return idToMarketItem[itemId];
    }
}
