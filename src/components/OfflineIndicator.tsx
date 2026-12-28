import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="glass-surface-strong fixed bottom-24 md:bottom-5 left-4 right-4 md:right-auto z-50 flex items-center gap-2.5 rounded-full border-[#f59e0b]/40 px-4 py-2.5 text-xs font-medium text-[#f4f4f5]"
    >
      <WifiOff className="h-4 w-4 text-[#f59e0b] shrink-0" aria-hidden="true" />
      <span>Sin conexión — Mostrando catálogo guardado en tu equipo.</span>
    </div>
  );
};
