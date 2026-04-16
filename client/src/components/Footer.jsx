/**
 * Footer Component
 * ----------------
 * Minimal, premium footer with branding, navigation links,
 * and social placeholders.
 */

import React from "react";
import { Link } from "react-router-dom";
import { FaGithub, FaTwitter, FaDiscord } from "react-icons/fa";

const Footer = () => {
  return (
    <footer className="border-t border-surface-border/30 bg-dark-900/50 mt-auto">
      <div className="section-container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="relative w-8 h-8">
                <div className="absolute inset-0 bg-accent-gradient rounded-lg rotate-45" />
                <div className="absolute inset-[3px] bg-dark-900 rounded-[5px] rotate-45" />
                <div className="absolute inset-[6px] bg-accent-gradient rounded-[3px] rotate-45 opacity-60" />
              </div>
              <span className="text-lg font-bold">
                <span className="gradient-text">Meta</span>
                <span className="text-white">Canvas</span>
              </span>
            </Link>
            <p className="text-gray-500 text-sm max-w-sm leading-relaxed">
              The premier destination for discovering, collecting, and trading
              extraordinary digital assets on the blockchain.
            </p>
            <div className="flex gap-4">
              <a
                href="#"
                className="text-gray-500 hover:text-accent-purple transition-colors duration-300"
                aria-label="Twitter"
              >
                <FaTwitter size={18} />
              </a>
              <a
                href="#"
                className="text-gray-500 hover:text-accent-purple transition-colors duration-300"
                aria-label="Discord"
              >
                <FaDiscord size={18} />
              </a>
              <a
                href="#"
                className="text-gray-500 hover:text-accent-purple transition-colors duration-300"
                aria-label="GitHub"
              >
                <FaGithub size={18} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
              Marketplace
            </h4>
            <ul className="space-y-2">
              {[
                { name: "Explore", to: "/" },
                { name: "Create NFT", to: "/create" },
                { name: "My Collection", to: "/my-nfts" },
                { name: "My Listings", to: "/my-listings" },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-gray-500 text-sm hover:text-white transition-colors duration-300"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
              Resources
            </h4>
            <ul className="space-y-2">
              {["Documentation", "Smart Contracts", "API", "Support"].map(
                (item) => (
                  <li key={item}>
                    <a
                      href="#"
                      className="text-gray-500 text-sm hover:text-white transition-colors duration-300"
                    >
                      {item}
                    </a>
                  </li>
                )
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 border-t border-surface-border/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-xs">
            © {new Date().getFullYear()} MetaCanvas. All rights reserved.
          </p>
          <p className="text-gray-600 text-xs">
            Built on Ethereum • Powered by IPFS
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
