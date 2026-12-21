import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenGuide: () => void;
  compact?: boolean;
  fullWidth?: boolean;
}

export function PWAInstallButton({
  onOpenGuide,
  compact = false,
  fullWidth = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    onOpenGuide();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-white/[0.12] bg-white/[0.05] text-sm font-medium text-[#E6E8EE] transition-colors hover:border-[#E5A93B]/50 hover:bg-white/[0.09] ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5'
      } ${fullWidth ? 'w-full' : ''}`}
    >
      <Download className="h-4 w-4 shrink-0 text-[#E5A93B]" />
      <span>Instalar app</span>
    </button>
  );
}
