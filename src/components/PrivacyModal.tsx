import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  X,
  Download,
  Trash2,
  Check,
  Database,
  Lock,
  Smartphone,
  AlertTriangle,
} from 'lucide-react';
import { exportAllCachedData, getCacheSummary } from '../utils/cache';
import { exportFileSafely } from '../utils/exportHelpers';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeleteAllLocalData: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({
  isOpen,
  onClose,
  onDeleteAllLocalData,
}) => {
  const isOnline = useOnlineStatus();
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setFeedback(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const summary = getCacheSummary();
  const approxKb = Math.max(0.1, summary.approxBytes / 1024).toFixed(1);
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const handleExportLocalData = async () => {
    const payload = JSON.stringify(exportAllCachedData(), null, 2);
    const outcome = await exportFileSafely(
      `dashcam-local-data-${Date.now()}.json`,
      payload,
      'application/json'
    );
    if (outcome === 'shared') {
      setFeedback('Local data prepared for sharing.');
    } else if (outcome === 'downloaded') {
      setFeedback('Local data JSON downloaded.');
    } else if (outcome === 'copied') {
      setFeedback('Local data copied to clipboard.');
    } else {
      setFeedback('Unable to export data in this environment.');
    }
  };

  const handleConfirmDelete = () => {
    onDeleteAllLocalData();
    setConfirmReset(false);
    setFeedback('All local settings, active sessions, and run history have been permanently cleared.');
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#161b22] border border-[#30363d] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="pt-2.5 sm:hidden">
          <div className="w-10 h-1 bg-[#30363d] rounded-full mx-auto" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#30363d]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#3fb950]/15 text-[#3fb950] border border-[#3fb950]/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 id="privacy-modal-title" className="text-base font-bold text-white">
                Privacy &amp; Data Safety
              </h2>
              <p className="text-xs text-[#8b949e]">
                On-device storage disclosure &amp; data management
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Privacy and Data Safety"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#8b949e] hover:text-white hover:bg-[#30363d] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed text-[#8b949e]">
          {/* On-Device Guarantee */}
          <div className="p-4 rounded-xl bg-[#0d1117] border border-[#30363d] space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
              <Lock className="w-4 h-4 text-[#3fb950]" />
              <span>100% On-Device Processing</span>
            </div>
            <p>
              Cloud Optimised DashCam processes uploaded video previews, frame quality telemetry,
              and pipeline simulations locally on your device. No camera video, GPS coordinates,
              personal identifiers, or analytics are transmitted to external servers.
            </p>
            <ul className="space-y-1 pt-1 text-[#e6edf3]/90">
              <li>• Camera / Video Files: Read locally via browser file picker only; never uploaded.</li>
              <li>• Location &amp; GPX Tracks: Uses sample West Yorkshire survey coordinates or local files; never tracks live GPS.</li>
              <li>• Third-Party Tracking: None (zero advertising SDKs or cross-app trackers).</li>
            </ul>
          </div>

          {/* Local Storage Breakdown */}
          <div className="p-4 rounded-xl bg-[#0d1117] border border-[#30363d] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#e6edf3]">
                <Database className="w-4 h-4 text-[#58a6ff]" />
                <span>Stored on This Device</span>
              </div>
              <span className="font-mono tabular-nums text-[11px] text-[#58a6ff]">
                ~{summary.approxBytes > 0 ? `${approxKb} KB` : '0 KB'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
              <div className="p-2.5 rounded-lg bg-[#161b22] border border-[#30363d]/70">
                <div className="text-[#8b949e]">Config</div>
                <div className="text-[#e6edf3] font-semibold mt-0.5">
                  {summary.hasSavedConfig ? 'Saved' : 'Default'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#161b22] border border-[#30363d]/70">
                <div className="text-[#8b949e]">Session</div>
                <div className="text-[#e6edf3] font-semibold mt-0.5">
                  {summary.hasActiveSession ? 'Cached' : 'None'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#161b22] border border-[#30363d]/70">
                <div className="text-[#8b949e]">Run Logs</div>
                <div className="text-[#e6edf3] font-semibold mt-0.5">{summary.runCount} runs</div>
              </div>
            </div>
          </div>

          {/* Runtime & Version Info */}
          <div className="p-3.5 rounded-xl bg-[#0d1117] border border-[#30363d] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <span className="flex items-center gap-2 text-[#e6edf3]">
              <Smartphone className="w-4 h-4 text-[#8b949e]" />
              <span>v1.0.0 · {isStandalone ? 'Standalone App' : 'Web Runtime'}</span>
            </span>
            <span className={isOnline ? 'text-[#3fb950]' : 'text-[#d29922]'}>
              {isOnline ? 'Online' : 'Offline Cache Active'}
            </span>
          </div>

          {feedback && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#3fb950]/10 border border-[#3fb950]/30 text-[#3fb950] text-xs">
              <Check className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* User Data Controls */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={handleExportLocalData}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-sm font-medium text-[#e6edf3] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#58a6ff]" />
              <span>Export Local Data (JSON)</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#f85149]/10 hover:bg-[#f85149]/20 border border-[#f85149]/30 text-sm font-medium text-[#f85149] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete All Local Data</span>
              </button>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#f85149]/10 border border-[#f85149]/40 space-y-3">
                <div className="flex items-start gap-2 text-[#f85149] text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    This permanently clears your saved pipeline configuration, active/paused job
                    state, and cached run history from this device.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[44px] rounded-lg bg-[#21262d] border border-[#30363d] text-xs font-medium text-[#e6edf3] hover:bg-[#30363d] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="flex-1 min-h-[44px] rounded-lg bg-[#f85149] text-white text-xs font-semibold hover:bg-[#ff6b63] cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 pb-safe border-t border-[#30363d] bg-[#0d1117]/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-sm font-medium text-[#e6edf3] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
