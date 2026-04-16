/**
 * Pinata IPFS Upload Routes
 * -------------------------
 * Handles file and JSON metadata uploads to IPFS via Pinata SDK.
 *
 * POST /api/pinata/upload-file  — Accepts multipart file upload
 * POST /api/pinata/upload-json  — Accepts JSON body
 *
 * Both return: { success, ipfsHash, pinataUrl }
 */

const express = require("express");
const router = express.Router();
const multer = require("multer");
const pinataSDK = require("@pinata/sdk");
const fs = require("fs");
const path = require("path");

// Configure multer for temporary file storage
const upload = multer({
  dest: path.join(__dirname, "../uploads"),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB max
  fileFilter: (req, file, cb) => {
    // Allow images, videos, audio, and common NFT file types
    const allowed = /jpeg|jpg|png|gif|svg|webp|mp4|mp3|wav|glb|gltf/;
    const ext = path.extname(file.originalname).toLowerCase().slice(1);
    if (allowed.test(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type .${ext} is not supported`));
    }
  },
});

// Initialize Pinata SDK
// Initialize Pinata SDK
const getPinataConfig = () => {
  const apiKey = process.env.PINATA_API_KEY;
  const secretKey = process.env.PINATA_SECRET_KEY;

  // Check if keys exist and are NOT placeholders
  const isConfigured = 
    apiKey && 
    secretKey && 
    apiKey !== "your_pinata_api_key" && 
    secretKey !== "your_pinata_secret_key";

  if (!isConfigured) {
    console.log("⚠️  Pinata keys not configured or using placeholders. Switching to Mock IPFS Mode.");
    return null;
  }

  return new pinataSDK(apiKey, secretKey);
};

/**
 * Upload a file (image/media) to IPFS via Pinata.
 * Expects multipart form-data with field name "file".
 */
router.post("/upload-file", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "No file provided" });
    }

    const pinata = getPinataConfig();

    // ─── Mock Mode ──────────────────────────────────
    if (!pinata) {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      const mockHash = "QmMock" + Math.random().toString(36).substring(2, 12);
      
      console.log(`📡 Mock IPFS: Uploaded file ${req.file.originalname}`);
      
      // Clean up temp file
      if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

      return res.json({
        success: true,
        ipfsHash: mockHash,
        pinataUrl: `https://gateway.pinata.cloud/ipfs/${mockHash}`,
        isMock: true
      });
    }

    const readableStream = fs.createReadStream(req.file.path);
    const options = {
      pinataMetadata: { name: req.file.originalname },
      pinataOptions: { cidVersion: 1 },
    };

    const result = await pinata.pinFileToIPFS(readableStream, options);

    // Clean up temp file
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      ipfsHash: result.IpfsHash,
      pinataUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
    });
  } catch (error) {
    // Clean up temp file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
});

/**
 * Upload JSON metadata to IPFS via Pinata.
 * Expects JSON body: { name, description, image, attributes? }
 */
router.post("/upload-json", async (req, res, next) => {
  try {
    const { name, description, image, attributes } = req.body;

    if (!name || !description || !image) {
      return res.status(400).json({
        success: false,
        error: "name, description, and image are required",
      });
    }

    const pinata = getPinataConfig();

    // ─── Mock Mode ──────────────────────────────────
    if (!pinata) {
      await new Promise(resolve => setTimeout(resolve, 800));
      const mockHash = "QmMockJson" + Math.random().toString(36).substring(2, 12);
      
      console.log(`📡 Mock IPFS: Uploaded metadata for ${name}`);

      return res.json({
        success: true,
        ipfsHash: mockHash,
        pinataUrl: `https://gateway.pinata.cloud/ipfs/${mockHash}`,
        isMock: true
      });
    }

    const metadata = {
      name,
      description,
      image,
      attributes: attributes || [],
    };

    const options = {
      pinataMetadata: { name: `${name}-metadata` },
      pinataOptions: { cidVersion: 1 },
    };

    const result = await pinata.pinJSONToIPFS(metadata, options);

    res.json({
      success: true,
      ipfsHash: result.IpfsHash,
      pinataUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Test Pinata authentication.
 */
router.get("/test", async (req, res, next) => {
  try {
    const pinata = getPinata();
    const result = await pinata.testAuthentication();
    res.json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
