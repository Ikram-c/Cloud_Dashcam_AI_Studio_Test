import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2.5 rounded-xl bg-[#161b22]/95 backdrop-blur-md border border-[#d29922]/60 px-3.5 py-2.5 text-xs font-medium text-[#e6edf3] shadow-xl"
    >
      <WifiOff className="w-4 h-4 text-[#d29922] shrink-0" />
      <span>Offline Mode — Local simulation and cached datasets remain available.</span>
    </div>
  );
};
