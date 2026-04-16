import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { Web3Provider } from "./context/Web3Context";
import { ThemeProvider } from "./context/ThemeContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <Web3Provider>
          <App />
          <Toaster
            position="bottom-right"
          toastOptions={{
            duration: 4000,
            className: "toast-custom",
            style: {
              background: "#111128",
              color: "#f1f5f9",
              border: "1px solid #2a2a4a",
              borderRadius: "12px",
              padding: "14px 20px",
            },
            success: {
              iconTheme: { primary: "#7c3aed", secondary: "#f1f5f9" },
            },
            error: {
              iconTheme: { primary: "#ef4444", secondary: "#f1f5f9" },
            },
          }}
        />
        </Web3Provider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
