import React from 'react';
import {
  Camera,
  Cloud,
  PlayCircle,
  Settings,
  Film,
  Image as ImageIcon,
  MapPin,
  Server,
  PauseCircle,
  ShieldCheck,
  Code2,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { LegalTabId } from '../types';

interface HeaderProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenLegal: (tab?: LegalTabId) => void;
  jobState: 'idle' | 'running' | 'paused' | 'done' | 'failed';
  progressPct?: number;
}

const DESKTOP_NAV_ITEMS = [
  { id: 'welcome', label: 'Dashboard', icon: PlayCircle },
  { id: 'configure', label: 'Pipeline', icon: Settings },
  { id: 'review', label: 'Review', icon: Film },
  { id: 'gallery', label: 'Frames', icon: ImageIcon },
  { id: 'route', label: 'Coverage', icon: MapPin },
  { id: 'cloud', label: 'Cloud Sim', icon: Server },
];

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenLegal,
  jobState,
  progressPct = 0,
}) => {
  return (
    <header className="border-b border-[#30363d] bg-[#161b22]/90 backdrop-blur-md sticky top-0 z-40 pt-safe px-safe">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 h-[52px] md:h-16 flex items-center justify-between gap-3">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('welcome')}
          className="flex items-center gap-2.5 min-h-[44px] cursor-pointer group text-left whitespace-nowrap shrink-0"
        >
          <div className="relative w-8 h-8 rounded-lg bg-[#1f6feb]/20 border border-[#58a6ff]/40 flex items-center justify-center shrink-0">
            <Cloud className="w-4 h-4 text-[#58a6ff]" />
            <Camera className="w-3 h-3 text-[#3fb950] absolute -bottom-0.5 -right-0.5 bg-[#161b22] rounded-full p-0.5" />
          </div>
          <span className="font-semibold text-sm sm:text-base text-[#e6edf3] tracking-tight group-hover:text-[#58a6ff] transition-colors">
            <span className="sm:hidden">DashCam</span>
            <span className="hidden sm:inline">Cloud Optimised DashCam</span>
          </span>
        </button>

        {/* Zone 2: Desktop Navigation Links (Mobile uses fixed bottom tab bar) */}
        <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-1 overflow-x-auto">
          {DESKTOP_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = currentTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#58a6ff]/15 text-[#58a6ff] border border-[#58a6ff]/40'
                    : 'text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#30363d]/40 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Contextual Actions (Job Pill, Install, Embed, Legal & Privacy) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {jobState === 'running' ? (
            <button
              type="button"
              onClick={() => onSelectTab('processing')}
              className="flex items-center gap-2 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#3fb950]/15 text-[#3fb950] border border-[#3fb950]/40 text-xs font-mono tabular-nums cursor-pointer whitespace-nowrap"
            >
              <span className="w-2 h-2 rounded-full bg-[#3fb950] animate-ping" />
              <span>{progressPct}%</span>
            </button>
          ) : jobState === 'paused' ? (
            <button
              type="button"
              onClick={() => onSelectTab('processing')}
              className="flex items-center gap-1.5 min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#d29922]/15 text-[#d29922] border border-[#d29922]/40 text-xs font-mono tabular-nums cursor-pointer whitespace-nowrap"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span>Paused · {progressPct}%</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSelectTab('configure')}
              className="hidden sm:inline-flex items-center min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#58a6ff] text-[#04121f] font-semibold text-xs hover:bg-[#79b8ff] transition-colors cursor-pointer whitespace-nowrap"
            >
              New Extraction
            </button>
          )}

          <div className="hidden md:block">
            <PWAInstallButton variant="compact" />
          </div>

          <button
            type="button"
            onClick={() => onSelectTab('embed')}
            aria-label="Portfolio Embed Settings"
            title="Portfolio Embed Settings"
            aria-current={currentTab === 'embed' ? 'page' : undefined}
            className={`hidden md:flex min-w-[38px] min-h-[38px] items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              currentTab === 'embed'
                ? 'bg-[#58a6ff]/15 text-[#58a6ff] border-[#58a6ff]/40'
                : 'text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#30363d]/50 border-transparent'
            }`}
          >
            <Code2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            aria-label="Legal, Privacy and GDPR Center"
            title="Legal, Privacy & GDPR"
            className="min-w-[44px] min-h-[44px] md:min-w-[38px] md:min-h-[38px] flex items-center justify-center rounded-lg text-[#8b949e] hover:text-[#e6edf3] hover:bg-[#30363d]/50 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#3fb950]" />
          </button>
        </div>
      </div>
    </header>
  );
};
