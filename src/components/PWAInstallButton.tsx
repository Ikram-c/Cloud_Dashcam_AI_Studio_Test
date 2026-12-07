import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'menu-row';
  onActionComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onActionComplete,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    await install();
    onActionComplete?.();
  };

  if (isInstallable) {
    if (variant === 'menu-row') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#58a6ff]/15 border border-[#58a6ff]/40 text-left text-sm font-medium text-[#58a6ff] hover:bg-[#58a6ff]/20 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Download className="w-5 h-5 shrink-0" />
            <span>Install App on Device</span>
          </span>
          <span className="text-xs font-mono opacity-80">PWA</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 text-[#58a6ff]" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'menu-row' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#21262d] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] hover:bg-[#30363d] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Download className="w-5 h-5 text-[#58a6ff] shrink-0" />
              <span>Install on iPhone / iPad</span>
            </span>
            <span className="text-xs text-[#8b949e]">Guide</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#58a6ff]" />
            <span>Install on iOS</span>
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#161b22] border border-[#30363d] p-6 pb-safe shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-[#30363d] rounded-full mx-auto sm:hidden" />
              <div className="flex items-center justify-between">
                <h3 id="ios-install-title" className="text-base font-bold text-white">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#8b949e] hover:text-white hover:bg-[#30363d] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-[#8b949e]">
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#58a6ff]/15 text-[#58a6ff] flex items-center justify-center shrink-0 mt-0.5">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    Tap the <strong className="text-white">Share</strong> button in the Safari
                    navigation bar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#3fb950]/15 text-[#3fb950] flex items-center justify-center shrink-0 mt-0.5">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    Scroll down and tap <strong className="text-white">Add to Home Screen</strong>,
                    then confirm <strong className="text-white">Add</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#58a6ff] text-[#04121f] font-semibold text-sm hover:bg-[#79b8ff] transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
