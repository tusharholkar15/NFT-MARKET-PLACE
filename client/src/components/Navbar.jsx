/**
 * Navbar Component
 * ----------------
 * Responsive navigation bar with:
 * - Logo + brand name
 * - Navigation links (Home, Create, My NFTs, My Listings)
 * - Connect/Disconnect wallet button
 * - Mobile hamburger menu
 * - Premium glassmorphism integration
 */

import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { HiMenu, HiX } from "react-icons/hi";
import { IoWalletOutline, IoWallet, IoMoonOutline, IoSunnyOutline } from "react-icons/io5";
import { useWeb3 } from "../context/Web3Context";
import { useTheme } from "../context/ThemeContext";
import { truncateAddress } from "../utils/constants";

const NAV_LINKS = [
  { name: "Explore", path: "/" },
  { name: "Create", path: "/create" },
  { name: "My Collection", path: "/my-nfts" },
  { name: "Dashboard", path: "/my-listings" },
];

const Navbar = () => {
  const { account, isConnecting, isConnected, connectWallet, disconnectWallet } =
    useWeb3();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Track scroll for background opacity
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const isActive = (path) => location.pathname === path;

  return (
    <nav
      id="navbar"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 border-b ${
        scrolled
          ? "bg-white/70 dark:bg-dark-900/80 backdrop-blur-xl border-light-200 dark:border-white/5 py-2 shadow-card-light dark:shadow-card"
          : "bg-transparent border-transparent py-4"
      }`}
    >
      <div className="section-container">
        <div className="flex items-center justify-between h-16">
          {/* ── Logo ── */}
          <Link to="/" className="flex items-center gap-3 group" id="nav-logo">
            {/* Animated diamond logo */}
            <div className="relative w-10 h-10 flex items-center justify-center">
              <div className="absolute inset-0 bg-accent-gradient rounded-xl rotate-45 group-hover:rotate-[225deg] transition-all duration-700 shadow-glow" />
              <div className="absolute inset-[2px] bg-white dark:bg-dark-900 rounded-[10px] rotate-45 transition-colors duration-500" />
              <div className="absolute inset-[8px] bg-accent-gradient rounded-[6px] rotate-45 opacity-80" />
            </div>
            <span className="text-2xl font-black font-display tracking-tight ml-1">
              <span className="text-slate-900 dark:text-white">Meta</span>
              <span className="gradient-text">Canvas</span>
            </span>
          </Link>

          {/* ── Desktop Links ── */}
          <div className="hidden md:flex items-center gap-2 bg-light-100/50 dark:bg-dark-800/50 backdrop-blur-md px-2 py-1.5 rounded-full border border-light-200 dark:border-white/5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                id={`nav-link-${link.name.toLowerCase().replace(/\s/g, "-")}`}
                className={`px-5 py-2 rounded-full text-sm font-semibold font-display tracking-wide transition-all duration-300 ${
                  isActive(link.path)
                    ? "text-white bg-slate-900 dark:bg-white dark:text-slate-900 shadow-md"
                    : "text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/5"
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* ── Actions (Theme + Wallet) ── */}
          <div className="hidden md:flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-full border border-light-200 dark:border-white/10 bg-white/50 dark:bg-dark-800/50 text-slate-600 dark:text-gray-400 hover:text-accent-purple hover:border-accent-purple/50 transition-all duration-300 shadow-sm"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === "dark" ? <IoSunnyOutline size={18} /> : <IoMoonOutline size={18} />}
            </button>

            {isConnected ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-4 py-2 bg-white/50 dark:bg-dark-800/50 rounded-full border border-light-200 dark:border-white/10 shadow-sm">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm font-semibold font-mono text-slate-700 dark:text-gray-300">
                    {truncateAddress(account)}
                  </span>
                </div>
                <button
                  onClick={disconnectWallet}
                  id="btn-disconnect"
                  className="px-5 py-2 rounded-full text-sm font-semibold font-display tracking-wide text-slate-500 dark:text-gray-400
                             border border-light-200 dark:border-white/10 hover:border-red-500/50 hover:bg-red-50 dark:hover:bg-red-500/10
                             hover:text-red-500 transition-all duration-300"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                id="btn-connect-wallet"
                className="btn-primary flex items-center justify-center gap-2 !px-6 !py-2.5 !text-sm"
              >
                {isConnecting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <IoWalletOutline className="text-lg" />
                    Connect Wallet
                  </>
                )}
              </button>
            )}
          </div>

          {/* ── Mobile Hamburger ── */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            id="btn-mobile-menu"
            className="md:hidden p-2 text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {mobileOpen ? <HiX size={26} /> : <HiMenu size={26} />}
          </button>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-500 origin-top ${
          mobileOpen ? "max-h-96 opacity-100 scale-y-100" : "max-h-0 opacity-0 scale-y-95"
        }`}
      >
        <div className="bg-white/95 dark:bg-dark-900/95 backdrop-blur-xl border-t border-light-200 dark:border-white/5 px-4 py-6 space-y-3 shadow-xl">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`block px-5 py-3.5 rounded-xl text-base font-semibold font-display tracking-wide transition-all duration-300 ${
                isActive(link.path)
                  ? "text-white bg-slate-900 dark:bg-white dark:text-slate-900"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-light-100 dark:hover:bg-white/5"
              }`}
            >
              {link.name}
            </Link>
          ))}

          {/* Mobile wallet button */}
          <div className="pt-4 mt-2 border-t border-light-200 dark:border-white/5">
            {isConnected ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-5 py-3.5 bg-light-100 dark:bg-dark-800 rounded-xl border border-light-200 dark:border-white/5">
                  <IoWallet className="text-accent-purple text-xl" />
                  <span className="text-base font-medium font-mono text-slate-800 dark:text-gray-300">
                    {truncateAddress(account)}
                  </span>
                </div>
                <button
                  onClick={disconnectWallet}
                  className="w-full px-5 py-3.5 rounded-xl text-base font-semibold font-display text-red-500
                             border border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="btn-primary w-full flex items-center justify-center gap-2 !py-3.5 !text-base"
              >
                <IoWalletOutline className="text-xl" />
                {isConnecting ? "Connecting..." : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
