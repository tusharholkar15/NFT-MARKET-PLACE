import React from 'react';
import { motion } from 'framer-motion';

const PendingSpinner = () => {
  return (
    <div className="flex items-center space-x-2">
      <motion.div
        className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
      <span className="text-sm text-gray-500 dark:text-gray-400 font-medium animate-pulse">
        Processing...
      </span>
    </div>
  );
};

export default PendingSpinner;
