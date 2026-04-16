import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@contracts": path.resolve(
        __dirname,
        "../blockchain/artifacts/contracts"
      ),
    },
  },
  server: {
    port: 3000,
    // Allow importing compiled contract ABIs from the blockchain directory
    fs: {
      allow: [".."],
    },
  },
  build: {
    outDir: "dist",
  },
});
