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
const getPinata = () => {
  const apiKey = process.env.PINATA_API_KEY;
  const secretKey = process.env.PINATA_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error(
      "Pinata API keys not configured. Add PINATA_API_KEY and PINATA_SECRET_KEY to .env"
    );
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

    const pinata = getPinata();
    const readableStream = fs.createReadStream(req.file.path);

    const options = {
      pinataMetadata: {
        name: req.file.originalname,
      },
      pinataOptions: {
        cidVersion: 1,
      },
    };

    const result = await pinata.pinFileToIPFS(readableStream, options);

    // Clean up temp file
    fs.unlinkSync(req.file.path);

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

    const pinata = getPinata();

    // Standard NFT metadata format (ERC-721 / OpenSea compatible)
    const metadata = {
      name,
      description,
      image,
      attributes: attributes || [],
    };

    const options = {
      pinataMetadata: {
        name: `${name}-metadata`,
      },
      pinataOptions: {
        cidVersion: 1,
      },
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
