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
import { useWeb3 } from "../context/Web3Context";
import { resolveIPFS, truncateAddress } from "../utils/constants";
import { NFTCardSkeleton } from "../components/NFTCard";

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
        <div className="text-center space-y-6 animate-fade-in">
          <div className="text-6xl">🔐</div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Connect Your Wallet</h2>
          <p className="text-slate-600 dark:text-gray-500 max-w-md mx-auto">
            Connect your MetaMask wallet to view your active listings.
          </p>
          <button
            onClick={connectWallet}
            className="btn-primary flex items-center gap-2 mx-auto"
          >
            <IoWalletOutline className="text-lg" />
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-16 bg-light-50 dark:bg-dark-900 transition-colors duration-300">
      <div className="section-container">
        {/* Header */}
        <div className="mb-10 animate-slide-up">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-3">My Listings</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            NFTs you've listed for sale • {truncateAddress(account)}
          </p>
        </div>

        {/* Summary Stats */}
        {listings.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10 animate-slide-up">
            <div className="stat-card">
              <p className="text-3xl font-bold gradient-text">
                {listings.length}
              </p>
              <p className="text-sm text-gray-500 mt-1">Active Listings</p>
            </div>
            <div className="stat-card">
              <p className="text-3xl font-bold gradient-text">
                {listings
                  .reduce(
                    (sum, l) =>
                      sum +
                      parseFloat(ethers.utils.formatEther(l.price.toString())),
                    0
                  )
                  .toFixed(4)}
              </p>
              <p className="text-sm text-gray-500 mt-1">Total Value (ETH)</p>
            </div>
            <div className="stat-card">
              <p className="text-3xl font-bold gradient-text">
                {(
                  listings.reduce(
                    (sum, l) =>
                      sum +
                      parseFloat(ethers.utils.formatEther(l.price.toString())),
                    0
                  ) / listings.length
                ).toFixed(4)}
              </p>
              <p className="text-sm text-gray-500 mt-1">Avg. Price (ETH)</p>
            </div>
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <NFTCardSkeleton key={i} />
            ))}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {listings.map((listing) => (
              <div
                key={listing.itemId}
                onClick={() => navigate(`/nft/${listing.itemId}`)}
                className="glass-card overflow-hidden cursor-pointer group animate-fade-in"
              >
                {/* Image */}
                <div className="relative aspect-square overflow-hidden">
                  <img
                    src={listing.image}
                    alt={listing.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />

                  {/* Status Badge */}
                  <div className="absolute top-3 left-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium
                                  backdrop-blur-md ${
                                    listing.sold
                                      ? "bg-green-500/20 text-green-400 border border-green-500/30"
                                      : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                  }`}
                    >
                      {listing.sold ? (
                        <>
                          <HiCheckCircle />
                          Sold
                        </>
                      ) : (
                        <>
                          <HiClock />
                          Listed
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 space-y-3">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                    {listing.name}
                  </h3>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <FaEthereum className="text-accent-purple text-sm" />
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {parseFloat(
                          ethers.utils.formatEther(listing.price.toString())
                        ).toFixed(4)}
                      </span>
                      <span className="text-xs text-slate-500">ETH</span>
                    </div>
                    <span className="text-xs text-gray-500">
                      #{listing.tokenId}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-24 space-y-6 animate-fade-in">
            <div className="text-6xl">📢</div>
            <h3 className="text-xl font-semibold text-white">
              No active listings
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              You haven't listed any NFTs for sale yet. Create an NFT or resell
              one from your collection.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/create" className="btn-primary">
                Create NFT
              </Link>
              <Link to="/my-nfts" className="btn-secondary">
                View Collection
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyListings;
