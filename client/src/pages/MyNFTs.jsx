/**
 * MyNFTs Page
 * -----------
 * Displays all NFTs owned by the connected wallet
 * (purchased from the marketplace, not currently listed).
 * Includes option to resell each NFT.
 */

import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { FaEthereum } from "react-icons/fa";
import { HiTag } from "react-icons/hi";
import { IoWalletOutline } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";
import Tilt from "react-parallax-tilt";
import { useWeb3 } from "../context/Web3Context";
import { resolveIPFS, truncateAddress, MARKETPLACE_ADDRESS } from "../utils/constants";
import Loader from "../components/Loader";
import { NFTCardSkeleton } from "../components/NFTCard";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.4 } },
};

const MyNFTs = () => {
  const navigate = useNavigate();
  const {
    nftContract,
    marketplaceContract,
    account,
    isConnected,
    connectWallet,
  } = useWeb3();

  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reselling, setReselling] = useState(null); // itemId being resold
  const [resellPrice, setResellPrice] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  /**
   * Fetch NFTs owned by the connected account.
   */
  useEffect(() => {
    const fetchMyNFTs = async () => {
      if (!marketplaceContract || !nftContract || !isConnected) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const items = await marketplaceContract.fetchMyNFTs();

        const nftData = await Promise.all(
          items.map(async (item) => {
            try {
              const tokenURI = await nftContract.tokenURI(item.tokenId);
              const metaUrl = resolveIPFS(tokenURI);
              const response = await fetch(metaUrl);
              const metadata = await response.json();

              return {
                itemId: item.itemId.toString(),
                tokenId: item.tokenId.toString(),
                seller: item.seller,
                owner: item.owner,
                price: item.price,
                name: metadata.name || "Untitled",
                description: metadata.description || "",
                image: resolveIPFS(metadata.image),
              };
            } catch {
              return null;
            }
          })
        );

        setNfts(nftData.filter(Boolean));
      } catch (error) {
        console.error("Failed to fetch my NFTs:", error);
        toast.error("Failed to load your NFTs");
      } finally {
        setLoading(false);
      }
    };

    fetchMyNFTs();
  }, [marketplaceContract, nftContract, isConnected]);

  /**
   * Resell an owned NFT.
   */
  const handleResell = async (itemId) => {
    if (!resellPrice || parseFloat(resellPrice) <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    setIsProcessing(true);
    try {
      // Approve marketplace
      const approvalTx = await nftContract.setApprovalForAll(
        MARKETPLACE_ADDRESS,
        true
      );
      await approvalTx.wait();

      // Get listing fee
      const listingPrice = await marketplaceContract.getListingPrice();
      const priceInWei = ethers.utils.parseEther(resellPrice);

      // Resell
      const tx = await marketplaceContract.resellToken(itemId, priceInWei, {
        value: listingPrice,
      });
      await tx.wait();

      toast.success("NFT relisted successfully!");
      setReselling(null);
      setResellPrice("");

      // Remove from list
      setNfts((prev) => prev.filter((n) => n.itemId !== itemId));
    } catch (error) {
      console.error("Resell failed:", error);
      if (error.code === "ACTION_REJECTED" || error.code === 4001) {
        toast.error("Transaction cancelled");
      } else {
        toast.error("Failed to resell NFT");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Not connected state
  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center bg-light-50 dark:bg-dark-900">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center space-y-6">
          <div className="text-6xl">🔐</div>
          <h2 className="text-3xl font-black font-display text-slate-900 dark:text-white tracking-tight">Connect Your Wallet</h2>
          <p className="text-slate-600 dark:text-gray-500 max-w-md mx-auto text-lg">
            Connect your MetaMask wallet to view your NFT collection.
          </p>
          <button
            onClick={connectWallet}
            className="btn-primary flex items-center justify-center gap-2 mx-auto"
          >
            <IoWalletOutline className="text-xl" />
            Connect Wallet
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16 bg-light-50 dark:bg-dark-900 transition-colors duration-300">
      {isProcessing && <Loader message="Relisting NFT..." fullScreen />}

      <div className="section-container">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center md:text-left"
        >
          <h1 className="text-4xl md:text-5xl font-black font-display tracking-tight text-slate-900 dark:text-white mb-3">My Collection</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            NFTs you've purchased • {truncateAddress(account)}
          </p>
        </motion.div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <NFTCardSkeleton key={i} />
            ))}
          </div>
        ) : nfts.length > 0 ? (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
          >
            {nfts.map((nft) => (
              <motion.div key={nft.itemId} variants={itemVariants}>
                <Tilt
                  tiltMaxAngleX={8}
                  tiltMaxAngleY={8}
                  scale={1.02}
                  transitionSpeed={2500}
                  className="h-full"
                >
                  <div
                    className="glass-card h-full flex flex-col group hover:shadow-card-hover transition-all duration-300 border border-light-200 dark:border-white/5"
                  >
                    {/* Image */}
                    <div
                      className="relative aspect-square overflow-hidden cursor-pointer rounded-t-[20px]"
                      onClick={() => navigate(`/nft/${nft.itemId}`)}
                    >
                      <div className="absolute inset-0 bg-slate-900/10 group-hover:bg-transparent transition-colors z-10" />
                      <img
                        src={nft.image}
                        alt={nft.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                    </div>

                    {/* Details */}
                    <div className="p-5 flex flex-col flex-grow justify-between space-y-4">
                      <div>
                        <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white truncate group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-accent-purple group-hover:to-accent-cyan transition-colors">
                          {nft.name}
                        </h3>

                        <div className="flex items-center gap-1.5 mt-2">
                          <FaEthereum className="text-accent-purple text-sm" />
                          <span className="text-sm font-bold font-mono text-slate-900 dark:text-white">
                            {parseFloat(
                              ethers.utils.formatEther(nft.price.toString())
                            ).toFixed(3)}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">ETH</span>
                        </div>
                      </div>

                      {/* Resell UI */}
                      <AnimatePresence mode="wait">
                        {reselling === nft.itemId ? (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="space-y-3 pt-3 border-t border-light-200 dark:border-white/10"
                          >
                            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500">Set New Price</label>
                            <div className="relative">
                              <FaEthereum className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-cyan text-sm" />
                              <input
                                type="number"
                                value={resellPrice}
                                onChange={(e) => setResellPrice(e.target.value)}
                                placeholder="e.g. 0.1"
                                step="0.001"
                                min="0.001"
                                className="input-field pl-10 py-2 text-sm font-mono !bg-white/80 dark:!bg-dark-800/80"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleResell(nft.itemId)}
                                disabled={isProcessing}
                                className="btn-primary flex-1 text-xs py-2 font-bold tracking-wide"
                              >
                                List NFT
                              </button>
                              <button
                                onClick={() => {
                                  setReselling(null);
                                  setResellPrice("");
                                }}
                                className="btn-secondary text-xs py-2 px-4 shadow-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="pt-2"
                          >
                            <button
                              onClick={() => setReselling(nft.itemId)}
                              className="w-full btn-secondary text-sm py-2.5 flex items-center justify-center gap-2 shadow-sm font-bold tracking-wide"
                            >
                              <HiTag className="text-lg text-accent-purple" />
                              Resell Item
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </Tilt>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          /* Empty State */
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center py-24 space-y-6">
            <div className="text-6xl">🎑</div>
            <h3 className="text-3xl font-black font-display tracking-tight text-slate-900 dark:text-white">
              No NFTs in your collection
            </h3>
            <p className="text-slate-600 dark:text-gray-400 max-w-md mx-auto text-lg pb-4">
              Purchase NFTs from the marketplace to see them here.
            </p>
            <Link to="/" className="btn-primary inline-flex items-center justify-center !px-8 !py-3">
              Explore Marketplace
            </Link>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default MyNFTs;
