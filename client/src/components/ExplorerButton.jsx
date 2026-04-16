import React from 'react';
import { HiExternalLink } from 'react-icons/hi';

const ExplorerButton = ({ hash, network = 'polygon' }) => {
  if (!hash) return null;

  // Choose explorer baseUrl based on network
  const baseUrl = network === 'amoy' 
    ? 'https://amoy.polygonscan.com/tx/' 
    : 'https://polygonscan.com/tx/';
    
  return (
    <a
      href={`${baseUrl}${hash}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-sm font-medium text-primary-600 bg-primary-50 hover:bg-primary-100 rounded-lg dark:text-primary-400 dark:bg-primary-900/20 dark:hover:bg-primary-900/40 transition-colors"
      title="View transaction on Explorer"
    >
      <span>View on Explorer</span>
      <HiExternalLink className="w-4 h-4" />
    </a>
  );
};

export default ExplorerButton;
