import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-lg border border-[#E5A93B]/40 bg-[#1B170F] px-4 py-2.5 text-xs font-medium text-[#F5D693] shadow-lg lg:bottom-5 lg:left-auto lg:right-5"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Modo sin conexión — Tus universos guardados siguen disponibles.</span>
    </div>
  );
}
