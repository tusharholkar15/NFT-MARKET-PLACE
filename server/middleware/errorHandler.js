/**
 * Global Error Handler Middleware
 * -------------------------------
 * Catches all errors thrown in route handlers and returns
 * a structured JSON response. Prevents leaking stack traces
 * in production.
 */

const errorHandler = (err, req, res, next) => {
  const errorMessage = err.message || err.toString() || "Unknown internal error";
  console.error("❌ Error:", errorMessage);
  if (!err.message) console.error("   Full Error Detail:", err);

  // Multer file size error
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      success: false,
      error: "File too large. Maximum size is 50MB.",
    });
  }

  // Multer file type error
  if (err.message && err.message.includes("not supported")) {
    return res.status(415).json({
      success: false,
      error: err.message,
    });
  }

  // Pinata API errors
  if (err.message && err.message.includes("Pinata")) {
    return res.status(503).json({
      success: false,
      error: "IPFS service unavailable. Check Pinata API key configuration.",
    });
  }

  // Default server error
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message,
  });
};

module.exports = errorHandler;
