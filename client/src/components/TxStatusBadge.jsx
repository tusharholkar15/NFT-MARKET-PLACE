import React from 'react';
import { HiCheckCircle, HiXCircle, HiClock } from 'react-icons/hi';

const TxStatusBadge = ({ status }) => {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
        <HiClock className="w-3.5 h-3.5" />
        <span>Pending</span>
      </span>
    );
  }

  if (status === 'success') {
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border border-green-200 dark:border-green-800/50">
        <HiCheckCircle className="w-3.5 h-3.5" />
        <span>Confirmed</span>
      </span>
    );
  }

  if (status === 'failed') {
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border border-red-200 dark:border-red-800/50">
        <HiXCircle className="w-3.5 h-3.5" />
        <span>Failed</span>
      </span>
    );
  }

  return null;
};

export default TxStatusBadge;
