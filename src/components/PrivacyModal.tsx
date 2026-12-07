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
  FileText,
  Scale,
  Sliders,
  BookOpen,
} from 'lucide-react';
import { ConsentPreferences, LegalTabId } from '../types';
import { exportAllCachedData, getCacheSummary } from '../utils/cache';
import { exportFileSafely } from '../utils/exportHelpers';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PrivacyModalProps {
  isOpen: boolean;
  initialTab?: LegalTabId;
  consent: ConsentPreferences;
  onUpdateConsent: (decision: 'accepted' | 'essential') => void;
  onClose: () => void;
  onDeleteAllLocalData: () => void;
}

const LEGAL_TABS: { id: LegalTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'privacy', label: 'Privacy & GDPR', icon: ShieldCheck },
  { id: 'terms', label: 'Terms & Safety', icon: Scale },
  { id: 'consent', label: 'Storage & Rights', icon: Sliders },
  { id: 'licenses', label: 'Licenses', icon: BookOpen },
];

export const PrivacyModal: React.FC<PrivacyModalProps> = ({
  isOpen,
  initialTab = 'privacy',
  consent,
  onUpdateConsent,
  onClose,
  onDeleteAllLocalData,
}) => {
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<LegalTabId>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setConfirmReset(false);
      setFeedback(null);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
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
  const approxKb = summary.approxBytes > 0 ? Math.max(0.1, summary.approxBytes / 1024).toFixed(1) : '0.0';
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const handleExportLocalData = async () => {
    const payload = JSON.stringify(exportAllCachedData(), null, 2);
    const outcome = await exportFileSafely(
      `dashcam-gdpr-data-export-${Date.now()}.json`,
      payload,
      'application/json'
    );
    if (outcome === 'shared') {
      setFeedback('On-device data archive prepared for sharing (GDPR Art. 20).');
    } else if (outcome === 'downloaded') {
      setFeedback('On-device data archive JSON downloaded (GDPR Art. 20).');
    } else if (outcome === 'copied') {
      setFeedback('On-device data archive copied to clipboard.');
    } else {
      setFeedback('Unable to export data in this browser context.');
    }
  };

  const handleConfirmDelete = () => {
    onDeleteAllLocalData();
    setConfirmReset(false);
    setFeedback('All local settings, sessions, run history, and consent records have been erased (GDPR Art. 17).');
  };

  const handleTogglePersistence = () => {
    const next = consent.localPersistence ? 'essential' : 'accepted';
    onUpdateConsent(next);
    setFeedback(
      next === 'accepted'
        ? 'Local persistence enabled. Pipeline configuration and run history will be saved on this device.'
        : 'Switched to Essential Only mode. Non-essential local storage has been purged.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#161b22] border border-[#30363d] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="pt-2.5 sm:hidden">
          <div className="w-10 h-1 bg-[#30363d] rounded-full mx-auto" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#30363d]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#3fb950]/15 text-[#3fb950] border border-[#3fb950]/30 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="legal-modal-title" className="text-base font-bold text-white truncate">
                Legal, Privacy &amp; GDPR Center
              </h2>
              <p className="text-xs text-[#8b949e] truncate">
                Cloud Optimised DashCam · v1.0.0 · Effective December 2026
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Legal and GDPR Center"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#8b949e] hover:text-white hover:bg-[#30363d] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Legal Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-[#30363d]/80 bg-[#0d1117]/40">
          <div
            role="tablist"
            aria-label="Legal and GDPR sections"
            className="flex items-center gap-1 p-1 rounded-xl bg-[#0d1117] border border-[#30363d] overflow-x-auto"
          >
            {LEGAL_TABS.map(({ id, label, icon: Icon }) => {
              const isSelected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(id)}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#21262d] text-[#e6edf3] shadow-sm'
                      : 'text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#58a6ff]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Content */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs sm:text-[13px] leading-relaxed text-[#8b949e]">
          {feedback && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#3fb950]/10 border border-[#3fb950]/30 text-[#3fb950] text-xs">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedback}</span>
            </div>
          )}

          {/* TAB 1: PRIVACY POLICY & GDPR */}
          {activeTab === 'privacy' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  1. Data Controller &amp; Publisher Information (GDPR Art. 13)
                </h3>
                <p>
                  This application (<strong className="text-[#e6edf3]">Cloud Optimised DashCam</strong>)
                  is published and maintained by an individual developer and personal portfolio
                  publisher (<strong className="text-[#e6edf3]">Ikram Choudhury</strong>). For privacy
                  inquiries, GDPR data subject requests, or security disclosures, contact the
                  publisher directly at{' '}
                  <a
                    href="mailto:ikramchoudhury0@gmail.com"
                    className="text-[#58a6ff] hover:underline"
                  >
                    ikramchoudhury0@gmail.com
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  2. Strictly On-Device Data Architecture
                </h3>
                <p>
                  We practice strict data minimization by design. All video playback inspection,
                  quality-gating simulations, solar geometry calculations, and coverage chunk
                  visualizations run locally inside your browser or mobile WebView:
                </p>
                <ul className="space-y-1.5 text-[#e6edf3]/90 list-disc pl-5">
                  <li>
                    <strong>User-Selected Video Files:</strong> Read transiently into local device
                    memory via the browser <code className="font-mono text-xs">File</code> API.
                    Object URLs are revoked on switch or close, and media is never uploaded.
                  </li>
                  <li>
                    <strong>Location &amp; GPX Telemetry:</strong> Uses bundled sample West
                    Yorkshire survey coordinates. The app never requests background GPS, device
                    location sensors, or live camera permissions.
                  </li>
                  <li>
                    <strong>Optional Local Storage:</strong> Only when you grant consent does the
                    app save pipeline presets, paused session state, and recent run summaries in
                    browser <code className="font-mono text-xs">localStorage</code>.
                  </li>
                  <li>
                    <strong>Zero Tracking or Third-Party Sharing:</strong> No analytics SDKs,
                    advertising networks, behavioral cookies, or third-party data processors receive
                    your data. No international data transfers occur.
                  </li>
                </ul>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  3. Lawful Basis, Retention &amp; Your Rights (UK GDPR, EU GDPR &amp; CCPA/CPRA)
                </h3>
                <p>
                  <strong className="text-[#e6edf3]">Lawful Basis:</strong> Optional browser
                  persistence relies on your explicit <strong className="text-[#e6edf3]">Consent</strong>{' '}
                  (Art. 6(1)(a) GDPR &amp; ePrivacy). In-memory runtime execution and storing your
                  consent choice rely on <strong className="text-[#e6edf3]">Strictly Necessary / Legitimate Interest</strong>{' '}
                  (Art. 6(1)(f)) to honor your privacy selection.
                </p>
                <p>
                  <strong className="text-[#e6edf3]">Retention:</strong> Cached items remain strictly
                  on your device until you withdraw consent or erase them in the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('consent')}
                    className="text-[#58a6ff] hover:underline cursor-pointer"
                  >
                    Storage &amp; Rights
                  </button>{' '}
                  tab. Under GDPR and CCPA/CPRA, you have the right to access, export (portability),
                  rectify, withdraw consent, and erase your data at any time. We do not sell or share
                  personal information.
                </p>
                <p>
                  <strong className="text-[#e6edf3]">Children &amp; Supervisory Authority:</strong>{' '}
                  This engineering utility is not directed at children under 16. If you reside in the
                  UK or EEA, you have the right to lodge a complaint with the UK Information
                  Commissioner&apos;s Office (ICO) or your local EU Data Protection Authority.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  4. Dashcam Footage &amp; Public-Road Privacy Notice
                </h3>
                <p>
                  If you load personal dashcam recordings into the local Footage Review player, you
                  act as the independent data controller for that footage. Before sharing screenshots
                  or clips captured on public roads, ensure compliance with applicable local laws
                  regarding identifiable faces, vehicle registration plates, and audio recording.
                </p>
              </section>
            </div>
          )}

          {/* TAB 2: TERMS OF SERVICE & SAFETY */}
          {activeTab === 'terms' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  1. Acceptance &amp; Permitted Use
                </h3>
                <p>
                  By accessing or installing Cloud Optimised DashCam (web, PWA, embedded portfolio
                  demo, or mobile wrapper), you agree to these Terms of Service. The software is
                  provided for engineering evaluation, educational demonstration, and local dashcam
                  pipeline workflow inspection.
                </p>
              </section>

              <section className="p-4 rounded-xl bg-[#0d1117] border border-[#d29922]/40 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#d29922]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>2. Road &amp; Driving Safety Disclaimer</span>
                </div>
                <p className="text-[#e6edf3]/90">
                  Never configure, interact with, or inspect this application while operating a
                  motor vehicle. Always pull over safely before using mobile devices. This software
                  is not an emergency recorder, ADAS safety system, or certified telematics device.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  3. Local Simulation &amp; Accuracy Notice
                </h3>
                <p>
                  Quality gating metrics, carrier coverage bounding boxes, and Vertex AI job
                  manifests in this client application operate in{' '}
                  <strong className="text-[#e6edf3]">Local Simulation Mode</strong> for deterministic
                  demonstration and offline reliability. Projected bandwidth savings, solar elevation
                  estimates, and cellular coverage windows are illustrative models and do not
                  guarantee live carrier throughput or cloud billing outcomes.
                </p>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  4. Intellectual Property, Warranty &amp; Liability
                </h3>
                <p>
                  Source code authored by the publisher is made available under the MIT License
                  unless otherwise noted. Third-party trademarks (including Vodafone, EE, O2, Three,
                  Google Cloud, Vertex AI, Apple, and Android) remain the property of their
                  respective owners and are referenced solely for technical interoperability.
                </p>
                <p>
                  THE APPLICATION IS PROVIDED &ldquo;AS IS&rdquo;, WITHOUT WARRANTY OF ANY KIND,
                  EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE,
                  OR NON-INFRINGEMENT. TO THE MAXIMUM EXTENT PERMITTED BY LAW, THE PUBLISHER SHALL
                  NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES ARISING FROM
                  USE OF THIS SOFTWARE.
                </p>
              </section>
            </div>
          )}

          {/* TAB 3: STORAGE, CONSENT & GDPR DATA RIGHTS */}
          {activeTab === 'consent' && (
            <div className="space-y-5">
              {/* Consent Toggle Controls */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-xl bg-[#0d1117] border border-[#30363d] gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[#3fb950]" />
                      <span>Strictly Necessary Runtime</span>
                    </div>
                    <p className="text-xs text-[#8b949e] mt-1">
                      Keeps active UI state in memory and stores your GDPR consent preference
                      (<code className="font-mono">dashcam_gdpr_consent_v1</code>).
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[#3fb950] shrink-0">Always Active</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#0d1117] border border-[#30363d] gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <Database className="w-4 h-4 text-[#58a6ff]" />
                      <span>Optional Local Persistence &amp; Run History</span>
                    </div>
                    <p className="text-xs text-[#8b949e] mt-1">
                      Saves pipeline configurations, paused sessions, and up to 8 recent simulation
                      summaries in on-device <code className="font-mono">localStorage</code>.
                      Disabling immediately clears non-essential keys.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={consent.localPersistence}
                    onClick={handleTogglePersistence}
                    className={`min-h-[44px] min-w-[84px] px-3.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                      consent.localPersistence
                        ? 'bg-[#3fb950]/15 text-[#3fb950] border-[#3fb950]/50'
                        : 'bg-[#21262d] text-[#8b949e] border-[#30363d] hover:text-white'
                    }`}
                  >
                    {consent.localPersistence ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              </div>

              {/* Transparent Storage Inventory */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#e6edf3]">On-Device Storage Inventory</span>
                  <span className="font-mono tabular-nums text-[#58a6ff]">~{approxKb} KB used</span>
                </div>
                <div className="border border-[#30363d] rounded-xl overflow-x-auto bg-[#0d1117]">
                  <table className="w-full text-left text-xs border-collapse font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-[#30363d] bg-[#161b22]/60 text-[#8b949e] font-sans">
                        <th className="py-2 px-3 font-medium">Storage Key</th>
                        <th className="py-2 px-3 font-medium">Category</th>
                        <th className="py-2 px-3 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#30363d]/60">
                      <tr>
                        <td className="py-2 px-3 text-[#e6edf3]">dashcam_gdpr_consent_v1</td>
                        <td className="py-2 px-3 text-[#8b949e] font-sans">Essential Compliance</td>
                        <td className="py-2 px-3 text-right text-[#3fb950]">
                          {consent.decision === 'unset' ? 'Unset' : consent.decision}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 text-[#e6edf3]">dashcam_config_v1</td>
                        <td className="py-2 px-3 text-[#8b949e] font-sans">Optional Preference</td>
                        <td className="py-2 px-3 text-right text-[#8b949e]">
                          {summary.hasSavedConfig ? 'Stored' : 'Empty'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 text-[#e6edf3]">dashcam_active_job_v1</td>
                        <td className="py-2 px-3 text-[#8b949e] font-sans">Optional Session</td>
                        <td className="py-2 px-3 text-right text-[#8b949e]">
                          {summary.hasActiveSession ? 'Stored' : 'Empty'}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 text-[#e6edf3]">dashcam_run_history_v1</td>
                        <td className="py-2 px-3 text-[#8b949e] font-sans">Optional History</td>
                        <td className="py-2 px-3 text-right text-[#8b949e]">
                          {summary.runCount} run{summary.runCount === 1 ? '' : 's'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="text-[11px] text-[#8b949e] font-mono tabular-nums flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Consent updated:{' '}
                    {consent.updatedAt
                      ? new Date(consent.updatedAt).toLocaleString()
                      : 'Not recorded yet'}
                  </span>
                  <span>Third-party cookies: 0</span>
                </div>
              </div>

              {/* Runtime Environment Summary */}
              <div className="p-3.5 rounded-xl bg-[#0d1117] border border-[#30363d] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <span className="flex items-center gap-2 text-[#e6edf3]">
                  <Smartphone className="w-4 h-4 text-[#8b949e]" />
                  <span>v1.0.0 · {isStandalone ? 'Standalone App' : 'Web Runtime'}</span>
                </span>
                <span className={isOnline ? 'text-[#3fb950]' : 'text-[#d29922]'}>
                  {isOnline ? 'Online' : 'Offline Cache Active'}
                </span>
              </div>

              {/* GDPR Data Portability & Erasure Actions */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportLocalData}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-sm font-medium text-[#e6edf3] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#58a6ff]" />
                  <span>Export My Local Data (GDPR Art. 15 &amp; 20)</span>
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#f85149]/10 hover:bg-[#f85149]/20 border border-[#f85149]/30 text-sm font-medium text-[#f85149] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Erase All Local Data &amp; Reset Consent (GDPR Art. 17)</span>
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#f85149]/10 border border-[#f85149]/40 space-y-3">
                    <div className="flex items-start gap-2 text-[#f85149] text-xs">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        This permanently removes your saved pipeline settings, active/paused job
                        state, cached run history, and stored consent record from this device.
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
                        Confirm Erasure
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: OPEN-SOURCE LICENSES, ATTRIBUTIONS & ACCESSIBILITY */}
          {activeTab === 'licenses' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-white">
                  1. Open-Source Software Licenses
                </h3>
                <p>
                  Cloud Optimised DashCam is built with open-source packages licensed primarily under
                  MIT and ISC licenses:
                </p>
                <div className="border border-[#30363d] rounded-xl overflow-hidden bg-[#0d1117] divide-y divide-[#30363d]/60 font-mono text-[11px]">
                  {[
                    { name: 'React & ReactDOM', license: 'MIT', author: 'Meta Platforms, Inc.' },
                    { name: 'Vite & vite-plugin-pwa', license: 'MIT', author: 'VoidZero & Vite PWA Team' },
                    { name: 'Tailwind CSS', license: 'MIT', author: 'Tailwind Labs, Inc.' },
                    { name: 'Lucide React Icons', license: 'ISC', author: 'Lucide Contributors' },
                    { name: 'Recharts', license: 'MIT', author: 'Recharts Group' },
                    { name: 'Workbox', license: 'MIT', author: 'Google LLC' },
                  ].map((pkg) => (
                    <div
                      key={pkg.name}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="text-[#e6edf3] font-medium">{pkg.name}</span>
                      <span className="text-[#8b949e]">
                        {pkg.author} · <span className="text-[#58a6ff]">{pkg.license}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  2. Scientific &amp; Algorithmic References
                </h3>
                <ul className="space-y-1.5 text-[#e6edf3]/90 list-disc pl-5">
                  <li>
                    <strong>Intrinsic Reflectance Recovery:</strong> Y. Weiss, &ldquo;Deriving
                    intrinsic images from image sequences,&rdquo; <em>ICCV 2001</em>.
                  </li>
                  <li>
                    <strong>Solar Geometry:</strong> NOAA Global Monitoring Laboratory Solar
                    Position Equations (public domain).
                  </li>
                  <li>
                    <strong>Coverage Clipping:</strong> Liang–Barsky parametric line clipping and
                    sweep-line interval intersection.
                  </li>
                </ul>
              </section>

              <section className="space-y-2 border-t border-[#30363d]/60 pt-4">
                <h3 className="text-sm font-semibold text-white">
                  3. Accessibility Statement (WCAG 2.1 AA)
                </h3>
                <p>
                  This application targets WCAG 2.1 Level AA conformance, including high-contrast
                  dark surfaces, keyboard and screen-reader semantics (<code className="font-mono">aria-modal</code>,{' '}
                  <code className="font-mono">role=&quot;switch&quot;</code>, visible focus rings),
                  minimum 44×44px mobile touch targets, 16px anti-zoom mobile inputs, and full{' '}
                  <code className="font-mono">prefers-reduced-motion</code> support. To report an
                  accessibility barrier, email{' '}
                  <a
                    href="mailto:ikramchoudhury0@gmail.com"
                    className="text-[#58a6ff] hover:underline"
                  >
                    ikramchoudhury0@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 pb-safe border-t border-[#30363d] bg-[#0d1117]/60 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#8b949e] truncate">
            © {new Date().getFullYear()} Ikram Choudhury · Individual Portfolio Publisher
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-sm font-medium text-[#e6edf3] cursor-pointer shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
