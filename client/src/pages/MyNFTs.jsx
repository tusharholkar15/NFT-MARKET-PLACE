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
import { useWeb3 } from "../context/Web3Context";
import { resolveIPFS, truncateAddress, MARKETPLACE_ADDRESS } from "../utils/constants";
import Loader from "../components/Loader";
import { NFTCardSkeleton } from "../components/NFTCard";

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
        <div className="text-center space-y-6 animate-fade-in">
          <div className="text-6xl">🔐</div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Connect Your Wallet</h2>
          <p className="text-slate-600 dark:text-gray-500 max-w-md mx-auto">
            Connect your MetaMask wallet to view your NFT collection.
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
      {isProcessing && <Loader message="Relisting NFT..." fullScreen />}

      <div className="section-container">
        {/* Header */}
        <div className="mb-10 animate-slide-up">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-3">My Collection</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            NFTs you've purchased • {truncateAddress(account)}
          </p>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <NFTCardSkeleton key={i} />
            ))}
          </div>
        ) : nfts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {nfts.map((nft) => (
              <div
                key={nft.itemId}
                className="glass-card overflow-hidden animate-fade-in"
              >
                {/* Image */}
                <div
                  className="aspect-square overflow-hidden cursor-pointer"
                  onClick={() => navigate(`/nft/${nft.itemId}`)}
                >
                  <img
                    src={nft.image}
                    alt={nft.name}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                  />
                </div>

                {/* Details */}
                <div className="p-4 space-y-3">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                    {nft.name}
                  </h3>

                  <div className="flex items-center gap-1.5">
                    <FaEthereum className="text-accent-purple text-sm" />
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {parseFloat(
                        ethers.utils.formatEther(nft.price.toString())
                      ).toFixed(4)}
                    </span>
                    <span className="text-xs text-slate-500">ETH (purchased)</span>
                  </div>

                  {/* Resell UI */}
                  {reselling === nft.itemId ? (
                    <div className="space-y-3 pt-2 border-t border-surface-border animate-slide-down">
                      <div className="relative">
                        <FaEthereum className="absolute left-3 top-1/2 -translate-y-1/2 text-accent-purple text-sm" />
                        <input
                          type="number"
                          value={resellPrice}
                          onChange={(e) => setResellPrice(e.target.value)}
                          placeholder="New price"
                          step="0.001"
                          min="0.001"
                          className="input-field pl-9 py-2 text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleResell(nft.itemId)}
                          disabled={isProcessing}
                          className="btn-primary flex-1 text-xs py-2"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => {
                            setReselling(null);
                            setResellPrice("");
                          }}
                          className="btn-secondary text-xs py-2 px-3"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setReselling(nft.itemId)}
                      className="w-full btn-secondary text-sm py-2 flex items-center justify-center gap-2"
                    >
                      <HiTag className="text-sm" />
                      Resell
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-24 space-y-6 animate-fade-in">
            <div className="text-6xl">🎑</div>
            <h3 className="text-xl font-semibold text-white">
              No NFTs in your collection
            </h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Purchase NFTs from the marketplace to see them here.
            </p>
            <Link to="/" className="btn-primary inline-block">
              Explore Marketplace
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyNFTs;
