/**
 * MetaCanvas Server
 * -----------------
 * Express API server for handling IPFS uploads via Pinata.
 * The frontend calls these endpoints to upload images and metadata
 * before minting NFTs on-chain.
 *
 * Endpoints:
 *   POST /api/pinata/upload-file  — Upload an image/file to IPFS
 *   POST /api/pinata/upload-json  — Upload JSON metadata to IPFS
 *   GET  /api/health              — Health check
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pinataRoutes = require("./routes/pinata");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ──────────────────────────────────────
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ─── Routes ─────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "MetaCanvas API",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/pinata", pinataRoutes);

// ─── Error Handling ─────────────────────────────────
app.use(errorHandler);

// ─── Start Server ───────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 MetaCanvas API running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);
});
