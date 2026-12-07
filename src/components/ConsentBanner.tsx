import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { LegalTabId } from '../types';

interface ConsentBannerProps {
  visible: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onManagePreferences: (tab: LegalTabId) => void;
}

export const ConsentBanner: React.FC<ConsentBannerProps> = ({
  visible,
  onAcceptAll,
  onEssentialOnly,
  onManagePreferences,
}) => {
  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Privacy and Local Storage Consent"
      className="fixed bottom-20 md:bottom-4 left-3 right-3 md:left-auto md:right-4 md:max-w-xl z-40 rounded-2xl bg-[#161b22]/95 backdrop-blur-md border border-[#30363d] p-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#3fb950]/15 text-[#3fb950] border border-[#3fb950]/30 flex items-center justify-center shrink-0 mt-0.5">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div className="space-y-3 min-w-0 flex-1">
          <div className="text-xs leading-relaxed text-[#8b949e]">
            <strong className="text-[#e6edf3]">On-device storage preference (GDPR):</strong> This
            app uses zero tracking cookies. Allow local browser storage to save pipeline presets,
            paused jobs, and run history on your device, or continue in essential memory-only mode.{' '}
            <button
              type="button"
              onClick={() => onManagePreferences('privacy')}
              className="text-[#58a6ff] hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAcceptAll}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#58a6ff] text-[#04121f] font-semibold text-xs hover:bg-[#79b8ff] transition-colors cursor-pointer whitespace-nowrap"
            >
              Accept Local Storage
            </button>
            <button
              type="button"
              onClick={onEssentialOnly}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer whitespace-nowrap"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => onManagePreferences('consent')}
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#8b949e] hover:text-[#e6edf3] transition-colors cursor-pointer whitespace-nowrap"
            >
              Preferences
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
