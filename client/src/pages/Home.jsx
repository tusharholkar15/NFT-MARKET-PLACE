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
import { IoRocketOutline } from "react-icons/io5";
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
      <section className="relative pt-32 pb-20 overflow-hidden bg-mesh">
        {/* Animated background orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-accent-purple/10 rounded-full blur-3xl animate-float" />
        <div
          className="absolute bottom-10 right-10 w-96 h-96 bg-accent-blue/10 rounded-full blur-3xl animate-float"
          style={{ animationDelay: "3s" }}
        />

        <div className="section-container relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-8 animate-slide-up">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-surface border border-light-200 dark:border-surface-border">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs font-medium text-slate-500 dark:text-gray-400">
                Live on Ethereum
              </span>
            </div>

            {/* Title */}
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black leading-tight tracking-tight">
              <span className="text-slate-900 dark:text-white">Discover & Collect</span>
              <br />
              <span className="gradient-text">Extraordinary NFTs</span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-slate-600 dark:text-gray-400 max-w-xl mx-auto leading-relaxed">
              The premier marketplace for unique digital assets. Create, buy, and
              sell NFTs with zero hassle.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#marketplace"
                className="btn-primary flex items-center gap-2 text-base px-8 py-4"
                id="btn-explore"
              >
                <IoRocketOutline className="text-xl" />
                Explore NFTs
              </a>
              <Link
                to="/create"
                className="btn-secondary flex items-center gap-2 text-base px-8 py-4"
                id="btn-create-hero"
              >
                Create NFT
              </Link>
            </div>

            {/* Stats */}
            <div className="flex items-center justify-center gap-8 sm:gap-16 pt-8">
              {[
                {
                  label: "NFTs Listed",
                  value: nfts.length.toString(),
                },
                {
                  label: "Total Volume",
                  value: nfts.length > 0
                    ? `${nfts
                        .reduce(
                          (sum, n) =>
                            sum +
                            parseFloat(ethers.utils.formatEther(n.price.toString())),
                          0
                        )
                        .toFixed(2)} ETH`
                    : "0 ETH",
                },
                { label: "Artists", value: new Set(nfts.map((n) => n.seller)).size.toString() },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="text-2xl sm:text-3xl font-bold gradient-text">
                    {stat.value}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Marketplace Section ── */}
      <section id="marketplace" className="py-16 section-container">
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
