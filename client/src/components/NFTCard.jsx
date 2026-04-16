/**
 * NFTCard Component
 * -----------------
 * Displays an individual NFT in the marketplace grid.
 * Features:
 * - Image with lazy loading and error fallback
 * - Title, price (ETH), and owner address
 * - Hover: scale up, glow shadow, gradient border
 * - Skeleton loading variant
 * - Click navigates to detail page
 */

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import { FaEthereum } from "react-icons/fa";
import { truncateAddress } from "../utils/constants";

/**
 * Skeleton placeholder shown while NFT data is loading.
 */
export const NFTCardSkeleton = () => (
  <div className="glass-card overflow-hidden animate-pulse">
    <div className="aspect-square bg-slate-200 dark:bg-dark-500" />
    <div className="p-4 space-y-3">
      <div className="h-5 bg-slate-200 dark:bg-dark-400 rounded-lg w-3/4" />
      <div className="h-4 bg-slate-200 dark:bg-dark-400 rounded-lg w-1/2" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-4 bg-slate-200 dark:bg-dark-400 rounded-lg w-1/3" />
        <div className="h-4 bg-slate-200 dark:bg-dark-400 rounded-lg w-1/4" />
      </div>
    </div>
  </div>
);

const NFTCard = ({ item }) => {
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const { itemId, name, image, price, seller, owner } = item;

  // Format price from wei to ETH
  const currentPrice = item.isAuction && item.highestBid > 0 ? item.highestBid : item.price;
  const priceInEth = currentPrice ? ethers.utils.formatEther(currentPrice.toString()) : "0";

  // Determine display address (seller if listed, owner if owned)
  const displayAddress = seller || owner || "";

  const handleClick = () => {
    navigate(`/nft/${itemId}`);
  };

  return (
    <div
      onClick={handleClick}
      className="glass-card overflow-hidden cursor-pointer group animate-fade-in"
      id={`nft-card-${itemId}`}
    >
      {/* ── Image ── */}
      <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-dark-600">
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 skeleton" />
        )}

        {imageError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50 dark:bg-dark-600">
            <div className="text-center">
              <div className="text-4xl mb-2">🖼️</div>
              <p className="text-xs text-slate-400 dark:text-gray-500">Image unavailable</p>
            </div>
          </div>
        ) : (
          <img
            src={image}
            alt={name || "NFT"}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`w-full h-full object-cover transition-transform duration-500
                       group-hover:scale-110 ${imageLoaded ? "opacity-100" : "opacity-0"}`}
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
          {item.isAuction && (
            <span className="px-3 py-1 bg-accent-purple text-white text-[10px] font-bold uppercase rounded-full shadow-glow">
              Auction
            </span>
          )}
          {item.sold && (
            <span className="px-3 py-1 bg-green-500 text-white text-[10px] font-bold uppercase rounded-full">
              Sold
            </span>
          )}
        </div>

        {/* Hover overlay */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-dark-900/80 via-transparent to-transparent
                      opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />

        {/* Price badge on hover */}
        <div
          className="absolute top-3 right-3 flex items-center gap-1 px-3 py-1.5
                      bg-white/80 dark:bg-dark-800/80 backdrop-blur-md rounded-full border border-light-200 dark:border-surface-border/50
                      opacity-0 group-hover:opacity-100 transition-all duration-300
                      translate-y-2 group-hover:translate-y-0"
        >
          <FaEthereum className="text-accent-purple text-sm" />
          <span className="text-sm font-semibold text-slate-900 dark:text-white">{parseFloat(priceInEth).toFixed(4)}</span>
        </div>
      </div>

      {/* ── Details ── */}
      <div className="p-4 space-y-3">
        {/* Title */}
        <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate group-hover:gradient-text transition-all duration-300">
          {name || "Untitled NFT"}
        </h3>

        {/* Price + Owner */}
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10px] text-gray-500 uppercase font-medium">
              {item.isAuction ? "Highest Bid" : "Price"}
            </span>
            <div className="flex items-center gap-1.5">
              <FaEthereum className="text-accent-purple text-sm" />
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {parseFloat(priceInEth).toFixed(4)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 rounded-full bg-accent-gradient" />
            <span className="text-xs text-slate-500 dark:text-gray-400">
              {truncateAddress(displayAddress)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NFTCard;
