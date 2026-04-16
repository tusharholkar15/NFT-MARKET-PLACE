/**
 * NFTCard Component
 * -----------------
 * Displays an individual NFT in the marketplace grid.
 * Features:
 * - 3D Tilt effect using react-parallax-tilt
 * - Framer motion reveal animations
 * - Image with lazy loading and error fallback
 * - Title, price (ETH), and owner address
 * - Premium hover glass and glow effects
 */

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import { FaEthereum } from "react-icons/fa";
import { motion } from "framer-motion";
import Tilt from "react-parallax-tilt";
import { truncateAddress } from "../utils/constants";

/**
 * Skeleton placeholder shown while NFT data is loading.
 */
export const NFTCardSkeleton = () => (
  <div className="glass-card overflow-hidden">
    <div className="skeleton aspect-square" />
    <div className="p-5 space-y-4">
      <div className="h-6 skeleton rounded-md w-3/4" />
      <div className="h-4 skeleton rounded-md w-1/2" />
      <div className="flex justify-between items-center pt-3 border-t border-light-200 dark:border-surface-border">
        <div className="h-5 skeleton rounded-md w-1/3" />
        <div className="h-5 skeleton rounded-md w-1/4" />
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
    >
      <Tilt
        tiltMaxAngleX={8}
        tiltMaxAngleY={8}
        perspective={1000}
        scale={1.02}
        transitionSpeed={2000}
        glareEnable={true}
        glareMaxOpacity={0.15}
        glareColor="#ffffff"
        glarePosition="all"
        className="h-full"
      >
        <div
          onClick={handleClick}
          className="glass-card h-full flex flex-col cursor-pointer group"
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
                  <p className="text-xs text-slate-400 dark:text-gray-500 font-medium tracking-wide">Image unavailable</p>
                </div>
              </div>
            ) : (
              <img
                src={image}
                alt={name || "NFT"}
                loading="lazy"
                onLoad={() => setImageLoaded(true)}
                onError={() => setImageError(true)}
                className={`w-full h-full object-cover transition-transform duration-700
                           group-hover:scale-110 ${imageLoaded ? "opacity-100" : "opacity-0"}`}
              />
            )}

            {/* Badges */}
            <div className="absolute top-3 left-3 z-10 flex flex-col gap-2">
              {item.isAuction && (
                <span className="px-3 py-1 bg-accent-purple text-white text-[10px] font-black uppercase tracking-wider rounded-full shadow-glow">
                  Auction
                </span>
              )}
              {item.sold && (
                <span className="px-3 py-1 bg-green-500 text-white text-[10px] font-black uppercase tracking-wider rounded-full">
                  Sold
                </span>
              )}
            </div>

            {/* Hover overlay */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-dark-900/90 via-dark-900/20 to-transparent
                          opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
            
            {/* Quick Action Button on Hover */}
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-4 group-hover:translate-y-0">
               <button className="btn-primary !px-6 !py-2 !text-sm flex shadow-glow-lg border border-white/20">
                  View Details
               </button>
            </div>
          </div>

          {/* ── Details ── */}
          <div className="p-5 flex-1 flex flex-col justify-between space-y-4 relative z-10 bg-white/10 dark:bg-transparent">
            {/* Title */}
            <div>
              <p className="text-[#9d4edd] text-xs font-bold uppercase tracking-wider mb-1">Artwork</p>
              <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white truncate group-hover:text-[#9d4edd] transition-colors duration-300">
                {name || "Untitled NFT"}
              </h3>
            </div>

            {/* Price + Owner */}
            <div className="flex items-end justify-between pt-4 border-t border-light-200 dark:border-white/10">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 dark:text-gray-400 font-bold uppercase tracking-widest mb-1">
                  {item.isAuction ? "Highest Bid" : "Price"}
                </span>
                <div className="flex items-center gap-1.5">
                  <FaEthereum className="text-accent-purple text-lg" />
                  <span className="text-lg font-black text-slate-900 dark:text-white leading-none">
                    {parseFloat(priceInEth).toFixed(3)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end">
                 <span className="text-[10px] text-slate-500 dark:text-gray-400 font-bold uppercase tracking-widest mb-1">
                  Owner
                </span>
                <div className="flex items-center gap-1.5 bg-light-100 dark:bg-surface-light px-2 py-1 rounded-md border border-light-200 dark:border-white/5">
                  <div className="w-3.5 h-3.5 rounded-full bg-accent-gradient" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-gray-300 font-mono">
                    {truncateAddress(displayAddress)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Tilt>
    </motion.div>
  );
};

export default NFTCard;
