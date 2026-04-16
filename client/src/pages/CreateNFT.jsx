/**
 * CreateNFT Page
 * --------------
 * Full NFT creation flow:
 * 1. Upload image (drag & drop + file picker)
 * 2. Enter metadata (title, description, price, royalty %)
 * 3. Upload image to IPFS → Upload metadata to IPFS
 * 4. Mint NFT via smart contract
 * 5. List on marketplace
 *
 * Includes a step-by-step progress indicator.
 */

import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ethers } from "ethers";
import toast from "react-hot-toast";
import {
  HiUpload,
  HiPhotograph,
  HiCurrencyDollar,
  HiCheckCircle,
  HiInformationCircle,
} from "react-icons/hi";
import { FaEthereum } from "react-icons/fa";
import { IoRocketOutline } from "react-icons/io5";
import { motion, AnimatePresence } from "framer-motion";
import { useWeb3 } from "../context/Web3Context";
import { uploadFileToIPFS, uploadJSONToIPFS } from "../utils/pinata";
import { MARKETPLACE_ADDRESS } from "../utils/constants";
import Loader from "../components/Loader";

// Steps for the progress indicator
const STEPS = [
  { label: "Upload to IPFS", icon: HiUpload },
  { label: "Mint NFT", icon: HiPhotograph },
  { label: "List on Market", icon: HiCurrencyDollar },
  { label: "Complete", icon: HiCheckCircle },
];

const CreateNFT = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const {
    nftContract,
    marketplaceContract,
    isConnected,
    account,
    connectWallet,
  } = useWeb3();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    royalty: "2.5",
    listingType: "fixed", // 'fixed' or 'auction'
    duration: "1", // duration in days
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  // Progress state
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [loadingMessage, setLoadingMessage] = useState("");

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  /**
   * Handle file selection (from input or drag/drop).
   */
  const handleFileChange = (selectedFile) => {
    if (!selectedFile) return;

    // Validate file type
    const validTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/svg+xml",
      "image/webp",
    ];
    if (!validTypes.includes(selectedFile.type)) {
      toast.error("Please upload an image file (JPEG, PNG, GIF, SVG, WebP)");
      return;
    }

    // Validate file size (50MB max)
    if (selectedFile.size > 50 * 1024 * 1024) {
      toast.error("File size must be less than 50MB");
      return;
    }

    setFile(selectedFile);

    // Generate preview
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(selectedFile);
  };

  /**
   * Drag & drop handlers.
   */
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileChange(droppedFile);
  };

  /**
   * Handle form field changes.
   */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  /**
   * Validate all form fields.
   */
  const validateForm = () => {
    if (!file) {
      toast.error("Please upload an image");
      return false;
    }
    if (!formData.name.trim()) {
      toast.error("Please enter a name");
      return false;
    }
    if (!formData.description.trim()) {
      toast.error("Please enter a description");
      return false;
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      toast.error("Please enter a valid price");
      return false;
    }
    const royalty = parseFloat(formData.royalty);
    if (isNaN(royalty) || royalty < 0 || royalty > 10) {
      toast.error("Royalty must be between 0% and 10%");
      return false;
    }
    return true;
  };

  /**
   * Full creation flow: upload → mint → list.
   */
  const handleCreate = async (e) => {
    e.preventDefault();

    if (!isConnected) {
      toast.error("Please connect your wallet first");
      return;
    }
    if (!nftContract || !marketplaceContract) {
      toast.error("Smart contracts not initialized. Check deployment.");
      return;
    }
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // ── Step 1: Upload image to IPFS ──
      setCurrentStep(0);
      setLoadingMessage("Uploading image to IPFS...");
      const imageResult = await uploadFileToIPFS(file);
      if (!imageResult.success) throw new Error("Image upload failed");

      // ── Step 2: Upload metadata to IPFS ──
      setLoadingMessage("Uploading metadata to IPFS...");
      const metadata = {
        name: formData.name,
        description: formData.description,
        image: imageResult.pinataUrl,
        attributes: [
          { trait_type: "Creator", value: account },
          {
            trait_type: "Royalty",
            value: `${formData.royalty}%`,
          },
        ],
      };

      const metadataResult = await uploadJSONToIPFS(metadata);
      if (!metadataResult.success) throw new Error("Metadata upload failed");

      // ── Step 3: Mint NFT ──
      setCurrentStep(1);
      setLoadingMessage("Minting your NFT... Please confirm in MetaMask");
      const royaltyBasisPoints = Math.floor(
        parseFloat(formData.royalty) * 100
      ); // e.g., 2.5% → 250
      const mintTx = await nftContract.mintToken(
        metadataResult.pinataUrl,
        royaltyBasisPoints
      );
      const mintReceipt = await mintTx.wait();

      // Extract tokenId from the Transfer event
      const transferEvent = mintReceipt.events?.find(
        (e) => e.event === "Transfer"
      );
      const tokenId = transferEvent
        ? transferEvent.args.tokenId
        : await nftContract.getCurrentTokenId();

      // ── Step 4: List on marketplace ──
      setCurrentStep(2);
      setLoadingMessage("Listing on marketplace... Please confirm in MetaMask");
      const listingPrice = await marketplaceContract.getListingPrice();
      const priceInWei = ethers.utils.parseEther(formData.price);
      const nftAddress = nftContract.address;

      const isAuction = formData.listingType === "auction";
      const durationInSeconds = parseInt(formData.duration) * 24 * 60 * 60;

      const listTx = await marketplaceContract.createMarketItem(
        nftAddress,
        tokenId,
        priceInWei,
        isAuction,
        durationInSeconds,
        { value: listingPrice }
      );
      await listTx.wait();

      // ── Step 5: Complete ──
      setCurrentStep(3);
      setLoadingMessage("NFT created and listed successfully!");

      toast.success("🎉 NFT created and listed successfully!");
      setTimeout(() => navigate("/"), 2000);
    } catch (error) {
      console.error("NFT creation failed:", error);
      if (error.code === "ACTION_REJECTED" || error.code === 4001) {
        toast.error("Transaction cancelled by user");
      } else {
        toast.error(error.message || "Failed to create NFT");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen pt-24 pb-16 bg-light-50 dark:bg-dark-900 transition-colors duration-500"
    >
      {/* Full-screen loader during creation */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Loader message={loadingMessage} fullScreen />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="section-container max-w-4xl relative z-10">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-10 text-center md:text-left"
        >
          <h1 className="text-4xl md:text-5xl font-black font-display text-slate-900 dark:text-white mb-3 tracking-tight">Create New NFT</h1>
          <p className="text-slate-600 dark:text-gray-400 text-lg">
            Upload your artwork, set your metadata, and list it instantly.
          </p>
        </motion.div>

        {/* Progress Steps */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-10 overflow-hidden"
            >
              <div className="flex items-center justify-between">
                {STEPS.map((step, i) => (
                  <div
                    key={step.label}
                    className="flex-1 flex flex-col items-center relative"
                  >
                    {/* Connector line */}
                    {i > 0 && (
                      <div
                        className={`absolute top-5 -left-1/2 w-full h-0.5 ${i <= currentStep ? "bg-accent-purple" : "bg-light-200 dark:bg-white/10"
                          } transition-colors duration-500`}
                      />
                    )}
                    {/* Step circle */}
                    <div
                      className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center
                                  transition-all duration-500 shadow-sm ${i < currentStep
                          ? "bg-accent-purple text-white shadow-glow"
                          : i === currentStep
                            ? "bg-accent-gradient text-white shadow-glow-lg animate-pulse-glow"
                            : "bg-white dark:bg-surface border border-light-200 dark:border-white/10 text-slate-400"
                        }`}
                    >
                      <step.icon className="text-lg" />
                    </div>
                    {/* Step label */}
                    <span
                      className={`mt-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider ${i <= currentStep ? "text-slate-900 dark:text-white" : "text-slate-400"
                        }`}
                    >
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.form
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          onSubmit={handleCreate}
          className="space-y-8 glass-card p-6 md:p-10 shadow-card-light dark:shadow-card-hover border-light-200 dark:border-white/5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* ── Left: Image Upload ── */}
            <div className="space-y-4">
              <label className="block text-sm font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300">
                Upload Artwork <span className="text-red-400">*</span>
              </label>
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative aspect-square rounded-3xl border-2 border-dashed
                           cursor-pointer transition-all duration-500 focus-within:ring-4 ring-accent-purple/20 overflow-hidden
                           flex items-center justify-center ${isDragging
                    ? "border-accent-purple bg-accent-purple/5 scale-[1.02]"
                    : preview
                      ? "border-transparent shadow-md"
                      : "border-light-300 dark:border-white/20 hover:border-accent-purple/50 bg-light-50 dark:bg-white/5"
                  }`}
                id="upload-area"
              >
                {preview ? (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full h-full">
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-dark-900/60 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-sm">
                      <p className="text-white font-bold font-display tracking-widest uppercase text-sm">Click to change</p>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-center p-8 space-y-5">
                    <div className="w-20 h-20 mx-auto rounded-full bg-white dark:bg-dark-800 shadow-sm flex items-center justify-center border border-light-200 dark:border-white/10 group-hover:scale-110 transition-transform duration-500">
                      <HiPhotograph className="text-4xl text-accent-purple" />
                    </div>
                    <div>
                      <p className="text-slate-900 dark:text-white font-semibold text-lg">
                        Drag & drop or browse
                      </p>
                      <p className="text-slate-500 dark:text-gray-400 text-sm mt-2">
                        Supports JPEG, PNG, GIF, WEBP.<br />Max file size 50MB.
                      </p>
                    </div>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e.target.files[0])}
                  className="hidden"
                  id="file-input"
                />
              </div>
            </div>

            {/* ── Right: Form Fields ── */}
            <div className="space-y-6">
              {/* Name */}
              <div>
                <label
                  htmlFor="nft-name"
                  className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300 mb-2.5"
                >
                  Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  id="nft-name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Ethereal Dreams #01"
                  className="input-field !bg-white/80 dark:!bg-dark-800/80"
                  maxLength={100}
                />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="nft-description"
                  className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300 mb-2.5"
                >
                  Description <span className="text-red-400">*</span>
                </label>
                <textarea
                  name="description"
                  id="nft-description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Tell the story of your artwork..."
                  rows={4}
                  className="input-field resize-none !bg-white/80 dark:!bg-dark-800/80"
                  maxLength={500}
                />
                <div className="flex justify-end mt-1.5">
                  <p className="text-xs text-slate-400 font-mono">
                    {formData.description.length}/500
                  </p>
                </div>
              </div>

              {/* Listing Type & Pricing */}
              <div className="space-y-4">
                <label className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300">
                  Listing Form <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, listingType: 'fixed' }))}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 font-semibold ${formData.listingType === 'fixed'
                        ? 'border-accent-purple bg-accent-purple/10 text-accent-purple shadow-sm'
                        : 'border-light-200 dark:border-white/10 bg-white dark:bg-surface text-slate-500 hover:border-accent-purple/30'
                      }`}
                  >
                    Fixed Price
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, listingType: 'auction' }))}
                    className={`p-4 rounded-xl border-2 transition-all duration-300 font-semibold ${formData.listingType === 'auction'
                        ? 'border-accent-purple bg-accent-purple/10 text-accent-purple shadow-sm'
                        : 'border-light-200 dark:border-white/10 bg-white dark:bg-surface text-slate-500 hover:border-accent-purple/30'
                      }`}
                  >
                    Timed Auction
                  </button>
                </div>
              </div>

              {/* Price */}
              <div>
                <label
                  htmlFor="nft-price"
                  className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300 mb-2.5"
                >
                  {formData.listingType === 'auction' ? 'Reserve Price' : 'Sale Price'} <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <FaEthereum className="absolute left-5 top-1/2 -translate-y-1/2 text-accent-cyan text-xl" />
                  <input
                    type="number"
                    name="price"
                    id="nft-price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0.05"
                    step="0.001"
                    min="0.001"
                    className="input-field pl-12 text-lg font-mono !bg-white/80 dark:!bg-dark-800/80"
                  />
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 font-bold uppercase tracking-widest text-sm">
                    ETH
                  </span>
                </div>
              </div>

              {/* Duration & Royalty Flex Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Duration */}
                <AnimatePresence>
                  {formData.listingType === 'auction' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <label htmlFor="nft-duration" className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300 mb-2.5">
                        Duration (Days)
                      </label>
                      <select
                        name="duration"
                        id="nft-duration"
                        value={formData.duration}
                        onChange={handleInputChange}
                        className="input-field !bg-white/80 dark:!bg-dark-800/80"
                      >
                        <option value="1">1 Day</option>
                        <option value="3">3 Days</option>
                        <option value="7">7 Days</option>
                        <option value="30">30 Days</option>
                      </select>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Royalty */}
                <div>
                  <label
                    htmlFor="nft-royalty"
                    className="block text-xs font-bold font-display uppercase tracking-widest text-slate-700 dark:text-gray-300 mb-2.5 flex items-center gap-1.5"
                  >
                    Royalty <HiInformationCircle className="text-accent-blue" title="Earnings on secondary market sales (max 10%)" />
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="royalty"
                      id="nft-royalty"
                      value={formData.royalty}
                      onChange={handleInputChange}
                      placeholder="2.5"
                      step="0.5"
                      min="0"
                      max="10"
                      className="input-field pr-12 font-mono !bg-white/80 dark:!bg-dark-800/80"
                    />
                    <span className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 font-bold uppercase text-sm">
                      %
                    </span>
                  </div>
                </div>
              </div>

              {/* Listing Fee Info */}
              <div className="p-5 rounded-2xl bg-light-100 dark:bg-white/5 border border-light-200 dark:border-white/10 space-y-3 mt-4 flex flex-col justify-center">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-semibold tracking-wide">Network</span>
                  <span className="px-2.5 py-1 bg-green-500/10 text-green-600 dark:text-green-400 text-xs font-bold uppercase tracking-wider rounded-md border border-green-500/20">Sepolia</span>
                </div>
                <div className="flex justify-between items-center text-sm border-t border-light-200 dark:border-white/10 pt-3">
                  <span className="text-slate-500 font-semibold tracking-wide">Marketplace Fee</span>
                  <span className="text-slate-900 dark:text-white font-mono font-bold">0.025 ETH</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Submit Button ── */}
          <div className="flex justify-end pt-6 border-t border-light-200 dark:border-white/10">
            {isConnected ? (
              <button
                type="submit"
                disabled={isLoading}
                id="btn-create-nft"
                className="btn-primary flex items-center gap-3 w-full sm:w-auto mt-2"
              >
                <IoRocketOutline className="text-2xl" />
                <span>Publish to Marketplace</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={connectWallet}
                className="btn-primary flex items-center gap-2 w-full sm:w-auto mt-2"
              >
                Connect Wallet First
              </button>
            )}
          </div>
        </motion.form>
      </div>
    </motion.div>
  );
};

export default CreateNFT;
