/**
 * App — Root Component
 * --------------------
 * Defines the application routes and overall layout
 * (Navbar + Page Content + Footer).
 */

import React from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import CreateNFT from "./pages/CreateNFT";
import NFTDetail from "./pages/NFTDetail";
import MyNFTs from "./pages/MyNFTs";
import MyListings from "./pages/MyListings";

function App() {
  return (
    <div className="min-h-screen flex flex-col bg-light-50 dark:bg-dark-900 transition-colors duration-300">
      {/* Navigation */}
      <Navbar />

      {/* Page Content */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/create" element={<CreateNFT />} />
          <Route path="/nft/:itemId" element={<NFTDetail />} />
          <Route path="/my-nfts" element={<MyNFTs />} />
          <Route path="/my-listings" element={<MyListings />} />
        </Routes>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
