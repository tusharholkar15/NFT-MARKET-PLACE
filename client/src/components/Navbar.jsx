/**
 * Navbar Component
 * ----------------
 * Responsive navigation bar with:
 * - Logo + brand name
 * - Navigation links (Home, Create, My NFTs, My Listings)
 * - Connect/Disconnect wallet button
 * - Mobile hamburger menu
 * - Glassmorphism background with scroll-triggered opacity
 */

import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { HiMenu, HiX } from "react-icons/hi";
import { IoWalletOutline, IoWallet, IoMoonOutline, IoSunnyOutline } from "react-icons/io5";
import { useWeb3 } from "../context/Web3Context";
import { useTheme } from "../context/ThemeContext";
import { truncateAddress } from "../utils/constants";

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "Create", path: "/create" },
  { name: "My NFTs", path: "/my-nfts" },
  { name: "My Listings", path: "/my-listings" },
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
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-light-100/80 dark:bg-dark-800/90 backdrop-blur-xl border-b border-light-200 dark:border-surface-border/50 shadow-lg"
          : "bg-transparent"
      }`}
    >
      <div className="section-container">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* ── Logo ── */}
          <Link to="/" className="flex items-center gap-3 group" id="nav-logo">
            {/* Animated diamond logo */}
            <div className="relative w-9 h-9">
              <div className="absolute inset-0 bg-accent-gradient rounded-lg rotate-45 group-hover:rotate-[225deg] transition-transform duration-500" />
              <div className="absolute inset-[3px] bg-dark-800 rounded-[5px] rotate-45" />
              <div className="absolute inset-[6px] bg-accent-gradient rounded-[3px] rotate-45 opacity-60" />
            </div>
            <span className="text-xl font-bold tracking-tight">
              <span className="gradient-text">Meta</span>
              <span className="text-slate-900 dark:text-white">Canvas</span>
            </span>
          </Link>

          {/* ── Desktop Links ── */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                id={`nav-link-${link.name.toLowerCase().replace(/\s/g, "-")}`}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                  isActive(link.path)
                    ? "text-white bg-accent-purple dark:bg-surface border border-accent-purple/30 shadow-glow"
                    : "text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-surface/50"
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
              className="p-2.5 rounded-xl border border-light-200 dark:border-surface-border bg-white dark:bg-surface text-slate-600 dark:text-gray-400 hover:text-accent-purple transition-all duration-300"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === "dark" ? <IoSunnyOutline size={20} /> : <IoMoonOutline size={20} />}
            </button>

            {isConnected ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-surface rounded-xl border border-light-200 dark:border-surface-border">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-sm font-medium text-slate-700 dark:text-gray-300">
                    {truncateAddress(account)}
                  </span>
                </div>
                <button
                  onClick={disconnectWallet}
                  id="btn-disconnect"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-gray-400
                             border border-surface-border hover:border-red-500/50
                             hover:text-red-400 transition-all duration-300"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                id="btn-connect-wallet"
                className="btn-primary flex items-center gap-2 text-sm"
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
            className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
          >
            {mobileOpen ? <HiX size={24} /> : <HiMenu size={24} />}
          </button>
        </div>
      </div>

      {/* ── Mobile Menu ── */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          mobileOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="bg-dark-800/95 backdrop-blur-xl border-t border-surface-border/50 px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`block px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                isActive(link.path)
                  ? "text-white bg-surface border border-accent-purple/30"
                  : "text-gray-400 hover:text-white hover:bg-surface/50"
              }`}
            >
              {link.name}
            </Link>
          ))}

          {/* Mobile wallet button */}
          <div className="pt-2 border-t border-surface-border/50">
            {isConnected ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-4 py-3 bg-surface rounded-xl">
                  <IoWallet className="text-accent-purple" />
                  <span className="text-sm text-gray-300">
                    {truncateAddress(account)}
                  </span>
                </div>
                <button
                  onClick={disconnectWallet}
                  className="w-full px-4 py-3 rounded-xl text-sm font-medium text-red-400
                             border border-red-500/30 hover:bg-red-500/10 transition-all"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="btn-primary w-full flex items-center justify-center gap-2 text-sm"
              >
                <IoWalletOutline className="text-lg" />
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
