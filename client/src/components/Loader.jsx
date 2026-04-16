/**
 * Loader Component
 * ----------------
 * Full-screen or inline loading spinner with animated gradient ring.
 * Used during blockchain transactions and data fetching.
 *
 * Props:
 * - message (string): Optional loading message to display
 * - fullScreen (boolean): Whether to show as full-screen overlay
 */

import React from "react";

const Loader = ({ message = "Processing...", fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-6">
      {/* Animated spinner ring */}
      <div className="relative w-20 h-20">
        {/* Outer ring */}
        <div
          className="absolute inset-0 rounded-full border-4 border-surface-border"
        />
        {/* Spinning gradient arc */}
        <div
          className="absolute inset-0 rounded-full border-4 border-transparent
                     border-t-accent-purple border-r-accent-blue animate-spin"
        />
        {/* Inner glow */}
        <div
          className="absolute inset-3 rounded-full bg-accent-gradient opacity-20 animate-pulse"
        />
        {/* Center dot */}
        <div
          className="absolute inset-[30%] rounded-full bg-accent-gradient shadow-glow"
        />
      </div>

      {/* Message */}
      <div className="text-center space-y-2">
        <p className="text-slate-900 dark:text-white font-medium text-lg">{message}</p>
        <p className="text-slate-500 dark:text-gray-500 text-sm">
          Please wait and do not close this page
        </p>
      </div>

      {/* Animated dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-accent-purple animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 z-[100] bg-light-50/90 dark:bg-dark-900/90 backdrop-blur-md
                    flex items-center justify-center transition-colors duration-300"
        id="loader-fullscreen"
      >
        {content}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-20" id="loader-inline">
      {content}
    </div>
  );
};

export default Loader;
