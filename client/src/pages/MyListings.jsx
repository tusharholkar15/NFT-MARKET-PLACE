/**
 * MyListings Page
 * ---------------
 * Displays all NFTs currently listed for sale by the connected wallet.
 * Shows listing status and pricing.
 */

import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import { FaEthereum } from "react-icons/fa";
import { HiClock, HiCheckCircle } from "react-icons/hi";
import { IoWalletOutline } from "react-icons/io5";
import { motion } from "framer-motion";
import Tilt from "react-parallax-tilt";
import { useWeb3 } from "../context/Web3Context";
import { resolveIPFS, truncateAddress } from "../utils/constants";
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

const MyListings = () => {
  const navigate = useNavigate();
  const {
    nftContract,
    marketplaceContract,
    account,
    isConnected,
    connectWallet,
  } = useWeb3();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  /**
   * Fetch NFTs listed by the connected account.
   */
  useEffect(() => {
    const fetchMyListings = async () => {
      if (!marketplaceContract || !nftContract || !isConnected) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const items = await marketplaceContract.fetchMyListedItems();

        const listingData = await Promise.all(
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
                sold: item.sold,
                name: metadata.name || "Untitled",
                description: metadata.description || "",
                image: resolveIPFS(metadata.image),
              };
            } catch {
              return null;
            }
          })
        );

        setListings(listingData.filter(Boolean));
      } catch (error) {
        console.error("Failed to fetch listings:", error);
        toast.error("Failed to load your listings");
      } finally {
        setLoading(false);
      }
    };

    fetchMyListings();
  }, [marketplaceContract, nftContract, isConnected]);

  // Not connected state
  if (!isConnected) {
    return (
      <div className="min-h-screen pt-24 pb-16 flex items-center justify-center bg-light-50 dark:bg-dark-900 transition-colors">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-6">
          <div className="text-6xl">🔐</div>
          <h2 className="text-3xl font-black font-display text-slate-900 dark:text-white tracking-tight">Connect Your Wallet</h2>
          <p className="text-slate-600 dark:text-gray-500 max-w-md mx-auto">
            Connect your MetaMask wallet to view your active dashboard.
          </p>
          <button
            onClick={connectWallet}
            className="btn-primary flex items-center gap-2 mx-auto"
          >
            <IoWalletOutline className="text-lg" />
            Connect Wallet
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16 bg-light-50 dark:bg-dark-900 transition-colors duration-300">
      <div className="section-container">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center md:text-left"
        >
          <h1 className="text-4xl md:text-5xl font-black font-display tracking-tight text-slate-900 dark:text-white mb-3">My Dashboard</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            Track metrics and manage active listings • {truncateAddress(account)}
          </p>
        </motion.div>

        {/* Summary Stats */}
        {listings.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12"
          >
            <div className="glass-card p-6 border border-light-200 dark:border-white/5 relative overflow-hidden group shadow-card-light dark:shadow-card hover:shadow-card-hover">
              <div className="absolute inset-0 bg-accent-gradient opacity-0 group-hover:opacity-5 transition-opacity duration-500" />
              <p className="text-4xl md:text-5xl font-black font-display gradient-text">
                {listings.length}
              </p>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mt-2">Active</p>
            </div>
            <div className="glass-card p-6 border border-light-200 dark:border-white/5 relative overflow-hidden group shadow-card-light dark:shadow-card hover:shadow-card-hover">
              <div className="absolute inset-0 bg-accent-gradient opacity-0 group-hover:opacity-5 transition-opacity duration-500" />
              <p className="text-4xl md:text-5xl font-black font-mono gradient-text">
                {listings
                  .reduce(
                    (sum, l) =>
                      sum +
                      parseFloat(ethers.utils.formatEther(l.price.toString())),
                    0
                  )
                  .toFixed(2)}
              </p>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mt-2">Value (ETH)</p>
            </div>
            <div className="glass-card p-6 border border-light-200 dark:border-white/5 relative overflow-hidden group shadow-card-light dark:shadow-card hover:shadow-card-hover">
              <div className="absolute inset-0 bg-accent-gradient opacity-0 group-hover:opacity-5 transition-opacity duration-500" />
              <p className="text-4xl md:text-5xl font-black font-mono gradient-text">
                {(
                  listings.reduce(
                    (sum, l) =>
                      sum +
                      parseFloat(ethers.utils.formatEther(l.price.toString())),
                    0
                  ) / listings.length
                ).toFixed(2)}
              </p>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mt-2">Avg Price</p>
            </div>
          </motion.div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <NFTCardSkeleton key={i} />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"
          >
            {listings.map((listing) => (
              <motion.div key={listing.itemId} variants={itemVariants}>
                <Tilt
                  tiltMaxAngleX={8}
                  tiltMaxAngleY={8}
                  scale={1.02}
                  transitionSpeed={2500}
                  className="h-full"
                >
                  <div
                    onClick={() => navigate(`/nft/${listing.itemId}`)}
                    className="glass-card h-full flex flex-col cursor-pointer group hover:shadow-card-hover transition-all duration-300 border border-light-200 dark:border-white/5"
                  >
                    {/* Image */}
                    <div className="relative aspect-square overflow-hidden rounded-t-[20px]">
                      <div className="absolute inset-0 bg-slate-900/10 group-hover:bg-transparent transition-colors z-10" />
                      <img
                        src={listing.image}
                        alt={listing.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />

                      {/* Status Badge */}
                      <div className="absolute top-4 left-4 z-20">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest backdrop-blur-md shadow-lg ${
                            listing.sold
                              ? "bg-green-500/20 text-green-600 dark:text-green-400 border border-green-500/30"
                              : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                          }`}
                        >
                          {listing.sold ? (
                            <>
                              <HiCheckCircle className="text-sm" />
                              Sold
                            </>
                          ) : (
                            <>
                              <HiClock className="text-sm" />
                              Listed
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-5 flex flex-col flex-grow justify-between">
                      <h3 className="text-lg font-bold font-display text-slate-900 dark:text-white truncate group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-accent-purple group-hover:to-accent-cyan transition-colors">
                        {listing.name}
                      </h3>

                      <div className="flex items-end justify-between pt-4 mt-4 border-t border-light-200 dark:border-white/5">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Price</span>
                          <div className="flex items-center gap-1">
                            <FaEthereum className="text-accent-purple text-sm" />
                            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                              {parseFloat(
                                ethers.utils.formatEther(listing.price.toString())
                              ).toFixed(3)}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono font-medium text-slate-500 bg-light-100 dark:bg-white/5 px-2.5 py-1 rounded-md border border-light-200 dark:border-white/5">
                          #{listing.tokenId}
                        </span>
                      </div>
                    </div>
                  </div>
                </Tilt>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          /* Empty State */
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-center py-24 space-y-6">
            <div className="text-6xl">✨</div>
            <h3 className="text-3xl font-black font-display tracking-tight text-slate-900 dark:text-white">
              No active listings
            </h3>
            <p className="text-slate-600 dark:text-gray-400 max-w-md mx-auto text-lg pb-4">
              You haven't listed any NFTs for sale yet. Create a stunning new NFT or resell
              one from your collection.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/create" className="btn-primary !px-8">
                Create NFT
              </Link>
              <Link to="/my-nfts" className="btn-secondary !px-8">
                View Collection
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default MyListings;
