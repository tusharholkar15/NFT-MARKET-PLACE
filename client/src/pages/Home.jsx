/**
 * Home Page
 * ---------
 * Main marketplace page featuring:
 * - Animated hero section with gradient text and CTA
 * - Stats bar (total NFTs, floor price, volume)
 * - Search bar + filters (price sort, search by name)
 * - Responsive NFT grid
 * - Empty state + loading skeletons
 */

import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { ethers } from "ethers";
import { HiSearch, HiAdjustments } from "react-icons/hi";
import { FaEthereum } from "react-icons/fa";
import { IoRocketOutline, IoPlanetOutline } from "react-icons/io5";
import { motion } from "framer-motion";
import Tilt from "react-parallax-tilt";
import { useWeb3 } from "../context/Web3Context";
import NFTCard, { NFTCardSkeleton } from "../components/NFTCard";
import { resolveIPFS, NFT_ADDRESS } from "../utils/constants";

const Home = () => {
  const { marketplaceContract, nftContract, isConnected } = useWeb3();
  const [nfts, setNfts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  /**
   * Fetch all market items and their metadata from IPFS.
   */
  useEffect(() => {
    const fetchNFTs = async () => {
      if (!marketplaceContract || !nftContract) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const items = await marketplaceContract.fetchMarketItems();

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

        setNfts(nftData.filter(Boolean));
      } catch (error) {
        console.error("Failed to fetch NFTs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNFTs();
  }, [marketplaceContract, nftContract]);

  /**
   * Filter and sort NFTs based on search query and sort selection.
   */
  const filteredNFTs = useMemo(() => {
    let result = [...nfts];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (nft) =>
          nft.name.toLowerCase().includes(query) ||
          nft.description.toLowerCase().includes(query)
      );
    }

    // Sort
    switch (sortBy) {
      case "price-low":
        result.sort((a, b) => {
          const pa = parseFloat(ethers.utils.formatEther(a.price.toString()));
          const pb = parseFloat(ethers.utils.formatEther(b.price.toString()));
          return pa - pb;
        });
        break;
      case "price-high":
        result.sort((a, b) => {
          const pa = parseFloat(ethers.utils.formatEther(a.price.toString()));
          const pb = parseFloat(ethers.utils.formatEther(b.price.toString()));
          return pb - pa;
        });
        break;
      case "newest":
      default:
        result.sort((a, b) => parseInt(b.itemId) - parseInt(a.itemId));
        break;
    }

    return result;
  }, [nfts, searchQuery, sortBy]);

  return (
    <div className="min-h-screen">
      {/* ── Hero Section ── */}
      <section className="relative pt-32 pb-24 overflow-hidden bg-aurora">
        {/* Animated background orbs */}
        <div className="absolute top-1/4 left-10 w-96 h-96 bg-accent-purple/20 rounded-full blur-[100px] animate-float opacity-50" />
        <div className="absolute bottom-10 right-1/4 w-[30rem] h-[30rem] bg-accent-blue/10 rounded-full blur-[120px] animate-float-delayed opacity-50" />

        <div className="section-container relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left Content */}
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="space-y-8"
            >
              {/* Badge */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/50 dark:bg-surface/50 backdrop-blur-md border border-light-300 dark:border-white/10"
              >
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-gray-300">
                  Live on Ethereum
                </span>
              </motion.div>

              {/* Title */}
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-[1.1] tracking-tight">
                <span className="text-slate-900 dark:text-white">Discover &</span><br />
                <span className="text-slate-900 dark:text-white">Collect </span>
                <span className="gradient-text">Extraordinary</span><br />
                <span className="text-slate-900 dark:text-white">NFTs.</span>
              </h1>

              {/* Subtitle */}
              <p className="text-lg sm:text-xl text-slate-600 dark:text-gray-400 max-w-lg leading-relaxed">
                The most secure, premium marketplace for forward-thinking digital assets. Create, buy, and trade instantly.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
                <a
                  href="#marketplace"
                  className="btn-primary flex items-center justify-center gap-2 text-base w-full sm:w-auto min-w-[160px]"
                >
                  <IoPlanetOutline className="text-xl" />
                  Explore
                </a>
                <Link
                  to="/create"
                  className="btn-secondary flex items-center justify-center gap-2 text-base w-full sm:w-auto min-w-[160px]"
                >
                  Create NFT
                </Link>
              </div>
              
              {/* Stats */}
              <div className="flex items-center gap-8 sm:gap-12 pt-10 border-t border-light-300 dark:border-surface-border">
                {[
                  { label: "Total Artworks", value: nfts.length.toString() },
                  { label: "Volume Traded", value: nfts.length > 0 ? `${nfts.reduce((sum, n) => sum + parseFloat(ethers.utils.formatEther(n.price.toString())), 0).toFixed(2)} ETH` : "0 ETH" },
                  { label: "Creators", value: new Set(nfts.map((n) => n.seller)).size.toString() },
                ].map((stat, i) => (
                  <motion.div 
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 + (i * 0.1) }}
                    className="text-left"
                  >
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-1">
                      {stat.value}
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-slate-500 uppercase tracking-wider">
                      {stat.label}
                    </p>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Right Content / Hero Graphic */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, rotate: -5 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
              className="relative hidden lg:block"
            >
              <Tilt tiltMaxAngleX={10} tiltMaxAngleY={10} perspective={1000} scale={1.02} transitionSpeed={2000}>
                <div className="relative w-full aspect-[4/5] rounded-[2rem] overflow-hidden shadow-glow-lg border border-white/20 dark:border-white/10 group">
                  {/* Mock Premium NFT Image */}
                  <img 
                    src="https://images.unsplash.com/photo-1634152962476-4b8a00e1915c?q=80&w=1000&auto=format&fit=crop" 
                    alt="Featured NFT" 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  
                  {/* Premium overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900/90 via-dark-900/20 to-transparent" />
                  
                  {/* Floating Content */}
                  <div className="absolute bottom-0 left-0 right-0 p-8">
                    <div className="flex justify-between items-end mb-4">
                      <div>
                        <p className="text-white/60 text-sm font-semibold uppercase tracking-wider mb-2">Featured Artwork</p>
                        <h3 className="text-3xl font-display font-bold text-white">Ethereal Dreams #01</h3>
                      </div>
                      <div className="glass-card !bg-white/10 p-3 rounded-xl border-white/20">
                        <p className="text-white/60 text-xs text-center uppercase mb-1">Current Bid</p>
                        <p className="text-white font-bold flex items-center gap-1">
                          <FaEthereum className="text-accent-cyan" /> 4.25 ETH
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Tilt>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Marketplace Section ── */}
      <section id="marketplace" className="py-24 section-container">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Marketplace
            </h2>
            <p className="text-slate-500 dark:text-gray-500 mt-1">
              Browse the latest NFTs available for purchase
            </p>
          </div>

          {/* Search + Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative">
              <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                placeholder="Search NFTs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                id="search-nfts"
                className="input-field pl-11 pr-4 py-3 w-full sm:w-64"
              />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <HiAdjustments className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                id="sort-nfts"
                className="input-field pl-11 pr-8 py-3 appearance-none cursor-pointer
                           bg-white dark:bg-dark-700 w-full sm:w-48"
              >
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low → High</option>
                <option value="price-high">Price: High → Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* NFT Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <NFTCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredNFTs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredNFTs.map((nft) => (
              <NFTCard key={nft.itemId} item={nft} />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-24 space-y-6">
            <div className="text-6xl">🎨</div>
            <div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                {searchQuery
                  ? "No NFTs match your search"
                  : isConnected
                  ? "No NFTs listed yet"
                  : "Connect your wallet"}
              </h3>
              <p className="text-slate-600 dark:text-gray-500 max-w-md mx-auto">
                {searchQuery
                  ? "Try adjusting your search terms or filters."
                  : isConnected
                  ? "Be the first to create and list an NFT on MetaCanvas!"
                  : "Connect your MetaMask wallet to explore the marketplace."}
              </p>
            </div>
            {!searchQuery && isConnected && (
              <Link to="/create" className="btn-primary inline-flex items-center gap-2">
                <IoRocketOutline />
                Create Your First NFT
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
