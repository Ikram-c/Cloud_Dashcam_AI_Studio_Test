import React, { useEffect, useState } from 'react';
import {
  PlayCircle,
  Settings,
  Film,
  Image as ImageIcon,
  MoreHorizontal,
  MapPin,
  Server,
  ShieldCheck,
  Activity,
  X,
  ChevronRight,
  Code2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { LegalTabId } from '../types';

interface MobileBottomNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenLegal: (tab?: LegalTabId) => void;
  jobState: 'idle' | 'running' | 'paused' | 'done' | 'failed';
  progressPct?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenLegal,
  jobState,
  progressPct = 0,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

  const hasActiveJob = jobState === 'running' || jobState === 'paused';
  const isMoreActive =
    currentTab === 'route' || currentTab === 'cloud' || currentTab === 'embed' || moreOpen;

  const navigateAndClose = (tab: string) => {
    setMoreOpen(false);
    onSelectTab(tab);
  };

  return (
    <>
      {/* Fixed Safe-Area Bottom Tab Bar (Mobile Only) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#161b22]/95 backdrop-blur-md border-t border-[#30363d] pb-safe px-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto">
          {[
            { id: 'welcome', label: 'Home', icon: PlayCircle },
            {
              id: hasActiveJob ? 'processing' : 'configure',
              label: hasActiveJob ? 'Active' : 'Pipeline',
              icon: hasActiveJob ? Activity : Settings,
              badge: hasActiveJob,
            },
            { id: 'review', label: 'Review', icon: Film },
            { id: 'gallery', label: 'Frames', icon: ImageIcon },
          ].map(({ id, label, icon: Icon, badge }) => {
            const isActive =
              currentTab === id ||
              (id === 'configure' && currentTab === 'complete') ||
              (id === 'processing' && currentTab === 'processing');

            return (
              <button
                key={label}
                type="button"
                onClick={() => navigateAndClose(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center min-h-[48px] py-1.5 transition-colors cursor-pointer ${
                  isActive ? 'text-[#58a6ff]' : 'text-[#8b949e] active:text-[#e6edf3]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {badge && (
                    <span
                      className={`absolute -top-0.5 -right-1 w-2 h-2 rounded-full ${
                        jobState === 'paused' ? 'bg-[#d29922]' : 'bg-[#3fb950]'
                      }`}
                    />
                  )}
                </div>
                <span className="text-[11px] font-medium tracking-tight mt-1">{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-label="More tools and settings"
            className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 transition-colors cursor-pointer ${
              isMoreActive ? 'text-[#58a6ff]' : 'text-[#8b949e] active:text-[#e6edf3]'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            <span className="text-[11px] font-medium tracking-tight mt-1">More</span>
          </button>
        </div>
      </nav>

      {/* Slide-Up Mobile More Tools Sheet */}
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="More Tools"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-[#161b22] border-t border-[#30363d] p-5 pb-safe space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[#30363d] rounded-full mx-auto mb-1" />

            <div className="flex items-center justify-between pb-1">
              <h3 className="text-sm font-bold text-white">Tools &amp; Controls</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close tools sheet"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#8b949e] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {hasActiveJob && (
                <button
                  type="button"
                  onClick={() => navigateAndClose('processing')}
                  className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
                >
                  <span className="flex items-center gap-3">
                    <Activity
                      className={`w-5 h-5 ${
                        jobState === 'paused' ? 'text-[#d29922]' : 'text-[#3fb950]'
                      }`}
                    />
                    <span>
                      {jobState === 'paused' ? 'Paused Job' : 'Active Extraction'} ({progressPct}%)
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#8b949e]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => navigateAndClose('configure')}
                className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
              >
                <span className="flex items-center gap-3">
                  <Settings className="w-5 h-5 text-[#58a6ff]" />
                  <span>Pipeline Configuration</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8b949e]" />
              </button>

              <button
                type="button"
                onClick={() => navigateAndClose('route')}
                className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
              >
                <span className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-[#3fb950]" />
                  <span>Carrier Coverage Map</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8b949e]" />
              </button>

              <button
                type="button"
                onClick={() => navigateAndClose('cloud')}
                className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
              >
                <span className="flex items-center gap-3">
                  <Server className="w-5 h-5 text-[#a371f7]" />
                  <span>Cloud Job Simulation</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8b949e]" />
              </button>

              <button
                type="button"
                onClick={() => navigateAndClose('embed')}
                className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
              >
                <span className="flex items-center gap-3">
                  <Code2 className="w-5 h-5 text-[#58a6ff]" />
                  <span>Portfolio Embed Settings</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8b949e]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenLegal('privacy');
                }}
                className="w-full flex items-center justify-between min-h-[52px] px-4 py-3 rounded-xl bg-[#0d1117] border border-[#30363d] text-left text-sm font-medium text-[#e6edf3] active:bg-[#21262d]"
              >
                <span className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#3fb950]" />
                  <span>Legal, Privacy &amp; GDPR</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8b949e]" />
              </button>

              <PWAInstallButton
                variant="menu-row"
                onActionComplete={() => setMoreOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
