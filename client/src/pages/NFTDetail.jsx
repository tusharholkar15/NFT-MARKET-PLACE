/**
 * NFTDetail Page
 * --------------
 * Detailed view of a single NFT with:
 * - Large image preview
 * - Full metadata display (title, description, price, owner, token ID)
 * - Buy button (if not owner, not sold)
 * - Resell option (if owner)
 * - Transaction loading states
 */

import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ethers } from "ethers";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { FaEthereum } from "react-icons/fa";
import {
  HiArrowLeft,
  HiExternalLink,
  HiTag,
  HiUser,
  HiIdentification,
  HiClock,
  HiChevronRight,
  HiBadgeCheck,
} from "react-icons/hi";
import { IoWalletOutline, IoRocketOutline } from "react-icons/io5";
import { useWeb3 } from "../context/Web3Context";
import { resolveIPFS, truncateAddress, NFT_ADDRESS, MARKETPLACE_ADDRESS } from "../utils/constants";
import Loader from "../components/Loader";
import ActivityChart from "../components/ActivityChart";
import ExplorerButton from "../components/ExplorerButton";
import PendingSpinner from "../components/PendingSpinner";
import TxStatusBadge from "../components/TxStatusBadge";

const NFTDetail = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const {
    nftContract,
    marketplaceContract,
    account,
    isConnected,
    connectWallet,
    pendingTransactions,
    addPendingTx,
    removePendingTx,
  } = useWeb3();

  const [nft, setNft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentTxHash, setCurrentTxHash] = useState(null);
  const [txStatus, setTxStatus] = useState(null);
  const [showResellForm, setShowResellForm] = useState(false);
  const [activeTab, setActiveTab] = useState("history"); // 'details' or 'history'

  // Auction specific state
  const [bidAmount, setBidAmount] = useState("");
  const [timeLeft, setTimeLeft] = useState("");
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [history, setHistory] = useState([]);
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);

  /**
   * Fetch NFT details from the marketplace contract.
   */
  useEffect(() => {
    const fetchNFT = async () => {
      if (!marketplaceContract || !nftContract || !itemId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const item = await marketplaceContract.getMarketItem(itemId);

        // Fetch metadata from IPFS
        const tokenURI = await nftContract.tokenURI(item.tokenId);
        const metaUrl = resolveIPFS(tokenURI);
        const response = await fetch(metaUrl);
        const metadata = await response.json();

        // Get royalty info
        let royaltyInfo = null;
        try {
          const [receiver, amount] = await nftContract.royaltyInfo(
            item.tokenId,
            ethers.utils.parseEther("1")
          );
          royaltyInfo = {
            receiver,
            percentage: (parseFloat(ethers.utils.formatEther(amount)) * 100).toFixed(1),
          };
        } catch {
          // ERC2981 not supported or failed
        }

        setNft({
          itemId: item.itemId.toString(),
          tokenId: item.tokenId.toString(),
          seller: item.seller,
          owner: item.owner,
          price: item.price,
          sold: item.sold,
          isAuction: item.isAuction,
          auctionEndTime: parseInt(item.auctionEndTime.toString()),
          highestBidder: item.highestBidder,
          highestBid: item.highestBid,
          name: metadata.name || "Untitled",
          description: metadata.description || "No description",
          image: resolveIPFS(metadata.image),
          attributes: metadata.attributes || [],
          royaltyInfo,
        });
      } catch (error) {
        console.error("Failed to fetch NFT:", error);
        toast.error("Failed to load NFT details");
      } finally {
        setLoading(false);
      }
    };

    fetchNFT();
  }, [marketplaceContract, nftContract, itemId]);

  /**
   * Fetch Activity History from blockchain events.
   */
  useEffect(() => {
    const fetchHistory = async () => {
      if (!marketplaceContract || !nft || isFetchingHistory) return;

      try {
        setIsFetchingHistory(true);
        const filter = marketplaceContract.filters.MarketItemCreated(null, null, nft.tokenId);
        const createdEvents = await marketplaceContract.queryFilter(filter);

        const soldFilter = marketplaceContract.filters.MarketItemSold(null, null, nft.tokenId);
        const soldEvents = await marketplaceContract.queryFilter(soldFilter);

        const bidFilter = marketplaceContract.filters.BidPlaced(nft.itemId);
        const bidEvents = await marketplaceContract.queryFilter(bidFilter);

        const cancelFilter = marketplaceContract.filters.AuctionCancelled(nft.itemId);
        const cancelEvents = await marketplaceContract.queryFilter(cancelFilter);

        const auctionEndFilter = marketplaceContract.filters.AuctionEnded(nft.itemId);
        const endEvents = await marketplaceContract.queryFilter(auctionEndFilter);

        const allEvents = [
          ...createdEvents.map(e => ({ type: 'Minted & Listed', from: e.args.seller, amount: e.args.price, timestamp: null, hash: e.transactionHash })),
          ...soldEvents.map(e => ({ type: 'Sold', from: e.args.seller, to: e.args.buyer, amount: e.args.price, timestamp: null, hash: e.transactionHash })),
          ...bidEvents.map(e => ({ type: 'Bid', from: e.args.bidder, amount: e.args.amount, timestamp: null, hash: e.transactionHash })),
          ...cancelEvents.map(e => ({ type: 'Cancelled', from: e.args.seller, timestamp: null, hash: e.transactionHash })),
          ...endEvents.map(e => ({ type: 'Settled', from: e.args.winner, amount: e.args.amount, timestamp: null, hash: e.transactionHash }))
        ];

        // To keep it simple, we skip fetching block timestamps for now or just order by hash/sequence
        setHistory(allEvents.reverse());
      } catch (error) {
        console.error("Error fetching history:", error);
      } finally {
        setIsFetchingHistory(false);
      }
    };

    if (nft) fetchHistory();
  }, [marketplaceContract, nft]);

  /**
   * Auction Countdown Timer.
   */
  useEffect(() => {
    if (!nft || !nft.isAuction || nft.sold) return;

    const timer = setInterval(() => {
      const now = Math.floor(Date.now() / 1000);
      const diff = nft.auctionEndTime - now;

      if (diff <= 0) {
        setSecondsRemaining(0);
        setTimeLeft("Auction Ended");
        clearInterval(timer);
      } else {
        setSecondsRemaining(diff);
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        const secs = diff % 60;
        setTimeLeft(`${days > 0 ? days + "d " : ""}${hours}h ${mins}m ${secs}s`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [nft]);

  /**
   * Buy the NFT.
   */
  const handleBuy = async () => {
    if (!isConnected) {
      toast.error("Please connect your wallet");
      return;
    }
    setIsProcessing(true);
    setTxStatus("pending");
    try {
      const tx = await marketplaceContract.buyMarketItem(
        NFT_ADDRESS,
        nft.itemId,
        { value: nft.price }
      );
      setCurrentTxHash(tx.hash);
      addPendingTx(tx.hash);
      toast.success(`Transaction sent!`);
      await tx.wait();
      setTxStatus("success");
      removePendingTx(tx.hash);
      toast.success("🎉 NFT purchased successfully!");
      navigate("/my-nfts");
    } catch (error) {
      console.error("Purchase failed:", error);
      setTxStatus("failed");
      toast.error(error.message || "Failed to purchase NFT");
    } finally {
      setIsProcessing(false);
    }
  };


  /**
   * Place a bid on an auction.
   */
  const handleBid = async (e) => {
    e.preventDefault();
    if (!isConnected) {
      toast.error("Please connect your wallet");
      return;
    }

    if (!bidAmount || parseFloat(bidAmount) <= 0) {
      toast.error("Please enter a valid bid amount");
      return;
    }

    setIsProcessing(true);
    setTxStatus("pending");
    try {
      const bidWei = ethers.utils.parseEther(bidAmount);
      const tx = await marketplaceContract.placeBid(nft.itemId, { value: bidWei });
      setCurrentTxHash(tx.hash);
      addPendingTx(tx.hash);
      toast.success(`Bid submitted!`);
      await tx.wait();
      setTxStatus("success");
      removePendingTx(tx.hash);
      toast.success("Bid placed successfully!");
      window.location.reload(); 
    } catch (error) {
      console.error("Bid failed:", error);
      setTxStatus("failed");
      toast.error(error.reason || error.message || "Failed to place bid");
    } finally {
      setIsProcessing(false);
    }
  };


  /**
   * Settles the auction and transfers the NFT.
   */
  const handleEndAuction = async () => {
    setIsProcessing(true);
    setTxStatus("pending");
    let currentHash = null;
    try {
      const tx = await marketplaceContract.endAuction(NFT_ADDRESS, nft.itemId);
      currentHash = tx.hash;
      setCurrentTxHash(tx.hash);
      addPendingTx(tx.hash);
      await tx.wait();
      setTxStatus("success");
      removePendingTx(tx.hash);
      toast.success("Auction settled successfully!");
      navigate("/my-nfts");
    } catch (error) {
      console.error("End auction failed:", error);
      setTxStatus("failed");
      toast.error(error.message || "Failed to settle auction");
      if (currentHash) removePendingTx(currentHash);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Cancels an unsold auction.
   */
  const handleCancelAuction = async () => {
    setIsProcessing(true);
    setTxStatus("pending");
    let currentHash = null;
    try {
      const tx = await marketplaceContract.cancelAuction(nft.itemId);
      currentHash = tx.hash;
      setCurrentTxHash(tx.hash);
      addPendingTx(tx.hash);
      await tx.wait();
      setTxStatus("success");
      removePendingTx(tx.hash);
      toast.success("Auction cancelled and NFT reclaimed.");
      navigate("/my-nfts");
    } catch (error) {
      console.error("Cancel failed:", error);
      setTxStatus("failed");
      toast.error(error.message || "Failed to cancel auction");
      if (currentHash) removePendingTx(currentHash);
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Resell the NFT.
   */
  const handleResell = async (e) => {
    e.preventDefault();

    if (!resellPrice || parseFloat(resellPrice) <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setIsProcessing(true);
    try {
      // First approve marketplace
      const approvalTx = await nftContract.setApprovalForAll(
        MARKETPLACE_ADDRESS,
        true
      );
      await approvalTx.wait();

      // Resell
      const listingPrice = await marketplaceContract.getListingPrice();
      const priceInWei = ethers.utils.parseEther(resellPrice);

      const tx = await marketplaceContract.resellToken(nft.itemId, priceInWei, {
        value: listingPrice,
      });
      await tx.wait();

      toast.success("NFT relisted successfully!");
      navigate("/my-listings");
    } catch (error) {
      console.error("Resell failed:", error);
      toast.error("Failed to resell NFT");
    } finally {
      setIsProcessing(false);
    }
  };

  // Determine if the connected user owns this NFT
  const canBuy = nft && !nft.sold && !isSeller && isConnected && !nft.isAuction;
  const isAuctionActive = nft && nft.isAuction && !nft.sold && (nft.auctionEndTime > Math.floor(Date.now() / 1000));
  const isAuctionEnded = nft && nft.isAuction && !nft.sold && (nft.auctionEndTime <= Math.floor(Date.now() / 1000));

  if (loading) return <Loader message="Loading NFT details..." />;

  if (!nft) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl">🔍</div>
          <h2 className="text-2xl font-bold text-white">NFT Not Found</h2>
          <p className="text-gray-500">
            This NFT doesn't exist or couldn't be loaded.
          </p>
          <Link to="/" className="btn-primary inline-block">
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const priceInEth = ethers.utils.formatEther(nft.price.toString());

  return (
    <div className="min-h-screen pt-24 pb-16 bg-light-50 dark:bg-dark-900 transition-colors duration-300">
      {isProcessing && (
        <Loader
          message="Processing transaction..."
          fullScreen
        />
      )}

      <div className="section-container max-w-6xl">
        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-8"
          id="btn-back"
        >
          <HiArrowLeft />
          Back
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-fade-in">
          {/* ── Left: Image ── */}
          <div className="space-y-4">
            <div className="glass-card overflow-hidden p-2">
              <img
                src={nft.image}
                alt={nft.name}
                className="w-full aspect-square object-cover rounded-xl"
                id="nft-detail-image"
              />
            </div>
          </div>

          {/* ── Right: Details ── */}
          <div className="space-y-6">
            {/* Status badge */}
            <div className="flex items-center gap-3">
              <span
                className={`badge ${
                  nft.sold
                    ? "bg-green-500/20 text-green-400 border-green-500/30"
                    : nft.isAuction
                    ? "bg-accent-purple/20 text-accent-purple border-accent-purple/30"
                    : "bg-accent-blue/20 text-accent-blue border-accent-blue/30"
                }`}
              >
                {nft.sold ? "Sold" : nft.isAuction ? "Auction" : "Fixed Price"}
              </span>
              <span className="text-xs text-gray-500">
                Token #{nft.tokenId}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white" id="nft-detail-title">
              {nft.name}
            </h1>

            {/* Description */}
            <p className="text-slate-600 dark:text-gray-400 leading-relaxed font-normal">{nft.description}</p>

            {/* Price / Auction Card */}
            <div className="glass-card p-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <p className="text-sm text-slate-500 dark:text-gray-500 uppercase tracking-wider">
                    {nft.isAuction ? (nft.highestBid > 0 ? "Highest Bid" : "Reserve Price") : "Price"}
                  </p>
                  <div className="flex items-baseline gap-3">
                    <FaEthereum className="text-accent-purple text-2xl" />
                    <span className="text-4xl font-bold text-slate-900 dark:text-white">
                      {parseFloat(ethers.utils.formatEther(nft.isAuction && nft.highestBid > 0 ? nft.highestBid : nft.price)).toFixed(4)}
                    </span>
                    <span className="text-lg text-slate-500">ETH</span>
                  </div>
                </div>

                {nft.isAuction && !nft.sold && (
                  <motion.div 
                    animate={secondsRemaining < 60 && secondsRemaining > 0 ? {
                      scale: [1, 1.05, 1],
                      color: ["#ffffff", "#ef4444", "#ffffff"],
                    } : {}}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="text-right space-y-2 px-4 py-2 rounded-xl bg-dark-500/30 border border-transparent"
                    style={secondsRemaining < 60 && secondsRemaining > 0 ? { borderColor: "rgba(239, 68, 68, 0.4)" } : {}}
                  >
                    <p className={`text-sm uppercase tracking-wider ${secondsRemaining < 60 && secondsRemaining > 0 ? "text-red-400 font-bold" : "text-gray-500"}`}>
                      {secondsRemaining < 60 && secondsRemaining > 0 ? "⚠️ Ending Soon" : "Time Remaining"}
                    </p>
                    <div className="flex items-center justify-end gap-2 font-bold text-xl">
                      <HiClock className={secondsRemaining < 60 && secondsRemaining > 0 ? "text-red-500 animate-pulse" : "text-accent-blue"} />
                      {timeLeft}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2">
                {/* Fixed Price Buy */}
                {canBuy && (
                  <button
                    onClick={handleBuy}
                    disabled={isProcessing}
                    id="btn-buy-nft"
                    className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4"
                  >
                    {isProcessing ? <PendingSpinner /> : (
                      <>
                        <IoWalletOutline className="text-xl" />
                        Buy Now
                      </>
                    )}
                  </button>
                )}

                {/* Auction Bidding */}
                {isAuctionActive && !isSeller && isConnected && (
                  <form onSubmit={handleBid} className="space-y-4">
                    <div className="relative">
                      <FaEthereum className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-purple" />
                      <input
                        type="number"
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        placeholder={`Min bid: ${(parseFloat(ethers.utils.formatEther(nft.highestBid > 0 ? nft.highestBid : nft.price)) * (nft.highestBid > 0 ? 1.05 : 1)).toFixed(4)} ETH`}
                        step="0.0001"
                        className="input-field pl-11"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4"
                    >
                      {isProcessing ? <PendingSpinner /> : (
                        <>
                          <HiTag className="text-xl" />
                          Place Bid
                        </>
                      )}
                    </button>
                    <p className="text-[10px] text-gray-500 text-center">
                      * Bids must be at least 5% higher than the current highest bid.
                    </p>
                  </form>
                )}

                {/* Auction Ending (By anyone if bids exist) */}
                {isAuctionEnded && !nft.sold && nft.highestBidder !== ethers.constants.AddressZero && (
                  <button
                    onClick={handleEndAuction}
                    disabled={isProcessing}
                    className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4 shadow-glow animate-pulse-glow"
                  >
                    {isProcessing ? <PendingSpinner /> : (
                      <>
                        <HiBadgeCheck className="text-xl" />
                        Settle Auction
                      </>
                    )}
                  </button>
                )}

                {/* Auction Cancellation (By seller if NO bids) */}
                {isAuctionEnded && isSeller && nft.highestBidder === ethers.constants.AddressZero && (
                  <button
                    onClick={handleCancelAuction}
                    disabled={isProcessing}
                    className="btn-secondary w-full flex items-center justify-center gap-2 py-4 text-lg"
                  >
                    {isProcessing ? <PendingSpinner /> : "Cancel Unsold Auction"}
                  </button>
                )}

                {isOwner && !showResellForm && (
                  <button
                    onClick={() => setShowResellForm(true)}
                    id="btn-show-resell"
                    className="btn-secondary w-full flex items-center justify-center gap-2 text-lg py-4"
                  >
                    <HiTag className="text-xl" />
                    Resell This NFT
                  </button>
                )}

                {!isConnected && (
                  <button
                    onClick={connectWallet}
                    className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4"
                  >
                    <IoWalletOutline className="text-xl" />
                    Connect Wallet
                  </button>
                )}
              </div>

              {/* Transaction Status */}
              {currentTxHash && (
                <div className="flex items-center justify-between p-4 mt-4 rounded-xl bg-light-100 dark:bg-dark-800 border border-light-200 dark:border-surface-border animate-fade-in">
                  <div className="flex items-center gap-3">
                    <TxStatusBadge status={txStatus} />
                    <span className="text-sm text-gray-500 dark:text-gray-400 font-medium">Transaction Status</span>
                  </div>
                  <ExplorerButton hash={currentTxHash} />
                </div>
              )}

              {/* Resell Form */}
              {showResellForm && (
                <form onSubmit={handleResell} className="space-y-4 pt-4 border-t border-surface-border animate-slide-down">
                  <div className="relative">
                    <FaEthereum className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-purple" />
                    <input
                      type="number"
                      value={resellPrice}
                      onChange={(e) => setResellPrice(e.target.value)}
                      placeholder="New price in ETH"
                      step="0.001"
                      min="0.001"
                      className="input-field pl-11"
                      id="resell-price-input"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="btn-primary flex-1 flex items-center justify-center"
                      id="btn-confirm-resell"
                    >
                      {isProcessing ? <PendingSpinner /> : "Relist NFT"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowResellForm(false)}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Tabbed Info Section */}
            <div className="space-y-6">
              <div className="flex items-center gap-6 border-b border-light-200 dark:border-surface-border">
                {["details", "history"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-4 text-sm font-semibold uppercase tracking-wider transition-all duration-300 relative ${
                      activeTab === tab
                        ? "text-accent-purple"
                        : "text-slate-400 hover:text-slate-600 dark:text-gray-500 dark:hover:text-gray-300"
                    }`}
                  >
                    {tab}
                    {activeTab === tab && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-purple"
                      />
                    )}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {activeTab === "details" ? (
                  <motion.div
                    key="details"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div className="glass-card p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent-purple/20 flex items-center justify-center">
                        <HiUser className="text-accent-purple" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Seller</p>
                        <p className="text-sm text-slate-900 dark:text-white font-medium">
                          {truncateAddress(nft.seller)}
                        </p>
                      </div>
                    </div>

                    <div className="glass-card p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent-blue/20 flex items-center justify-center">
                        <HiIdentification className="text-accent-blue" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Token ID</p>
                        <p className="text-sm text-slate-900 dark:text-white font-medium">#{nft.tokenId}</p>
                      </div>
                    </div>

                    {nft.royaltyInfo && (
                      <div className="glass-card p-4 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent-cyan/20 flex items-center justify-center">
                          <HiTag className="text-accent-cyan" />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Royalty</p>
                          <p className="text-sm text-slate-900 dark:text-white font-medium">
                            {nft.royaltyInfo.percentage}%
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="glass-card p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-accent-pink/20 flex items-center justify-center">
                        <HiExternalLink className="text-accent-pink" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Contract</p>
                        <p className="text-sm text-slate-900 dark:text-white font-medium">
                          {truncateAddress(NFT_ADDRESS)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="history"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="space-y-6"
                  >
                    {/* Price Chart */}
                    <div className="glass-card p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider">
                          Market Analysis
                        </h4>
                        <span className="text-[10px] text-accent-purple font-bold px-2 py-0.5 bg-accent-purple/10 rounded-md">
                          Live Data
                        </span>
                      </div>
                      <ActivityChart data={history} />
                    </div>

                    {/* Activity List */}
                    <div className="glass-card overflow-hidden">
                      <div className="max-h-60 overflow-y-auto">
                        {isFetchingHistory ? (
                          <div className="p-8 text-center text-slate-500 text-sm">Loading activity logs...</div>
                        ) : history.length > 0 ? (
                          <div className="divide-y divide-light-200 dark:divide-surface-border">
                            {history.map((event, i) => (
                              <div key={i} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-light-200 dark:bg-dark-500 flex items-center justify-center text-accent-cyan">
                                    <HiExternalLink className="text-xs" />
                                  </div>
                                  <div>
                                    <p className="text-sm text-slate-900 dark:text-white font-medium">{event.type}</p>
                                    <p className="text-xs text-slate-500 dark:text-gray-500">
                                      {event.from ? `From ${truncateAddress(event.from)}` : ""}
                                      {event.to ? ` to ${truncateAddress(event.to)}` : ""}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right">
                                  {event.amount && (
                                    <div className="flex items-center gap-1 text-slate-900 dark:text-white font-bold text-sm">
                                      <FaEthereum className="text-accent-purple text-[10px]" />
                                      {parseFloat(ethers.utils.formatEther(event.amount)).toFixed(4)}
                                    </div>
                                  )}
                                  <a
                                    href={`https://sepolia.etherscan.io/tx/${event.hash}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] text-accent-blue hover:underline"
                                  >
                                    Tx Hash
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-8 text-center text-slate-500 text-sm">No activity recorded yet.</div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NFTDetail;
