import React, { useState, useEffect } from 'react';
import { IdeSkeleton } from './IdeSkeleton';
import { IdeWorkspace } from './IdeWorkspace';

export const IdeApp: React.FC = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Show skeleton for a brief moment to allow Monaco CDN to begin loading
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <IdeSkeleton />;
  }

  return <IdeWorkspace />;
};
