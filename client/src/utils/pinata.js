/**
 * Pinata IPFS Upload Helpers
 * --------------------------
 * Client-side functions to upload files and metadata to IPFS
 * through the backend Pinata API routes.
 */

import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

/**
 * Upload an image/media file to IPFS via the backend.
 * @param {File} file — File object from a file input.
 * @returns {{ success: boolean, ipfsHash: string, pinataUrl: string }}
 */
export const uploadFileToIPFS = async (file) => {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await axios.post(
      `${API_URL}/api/pinata/upload-file`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        maxContentLength: 50 * 1024 * 1024, // 50MB
      }
    );

    return response.data;
  } catch (error) {
    console.error("IPFS file upload failed:", error);
    throw new Error(
      error.response?.data?.error || "Failed to upload file to IPFS"
    );
  }
};

/**
 * Upload NFT metadata JSON to IPFS via the backend.
 * @param {{ name: string, description: string, image: string, attributes?: Array }} metadata
 * @returns {{ success: boolean, ipfsHash: string, pinataUrl: string }}
 */
export const uploadJSONToIPFS = async (metadata) => {
  try {
    const response = await axios.post(
      `${API_URL}/api/pinata/upload-json`,
      metadata
    );

    return response.data;
  } catch (error) {
    console.error("IPFS JSON upload failed:", error);
    throw new Error(
      error.response?.data?.error || "Failed to upload metadata to IPFS"
    );
  }
};
