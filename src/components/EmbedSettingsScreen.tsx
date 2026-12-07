import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Code2,
  Copy,
  Check,
  Eye,
  ShieldCheck,
  Scale,
  Sliders,
  BookOpen,
  Globe,
  Sparkles,
} from 'lucide-react';
import { ConsentPreferences, EmbedViewId, LegalTabId } from '../types';
import {
  EmbedBuilderOptions,
  buildEmbedDemoUrl,
  buildHtmlIframeSnippet,
  buildGitHubPagesMarkdownSnippet,
} from '../utils/embedConfig';
import { copyTextSafely } from '../utils/exportHelpers';

interface EmbedSettingsScreenProps {
  onBack: () => void;
  consent: ConsentPreferences;
  onOpenLegal: (tab: LegalTabId) => void;
  onStartChromelessPreview: (view: EmbedViewId, autoRun: boolean, showEmbedBar: boolean) => void;
}

type SnippetTab = 'html' | 'markdown' | 'url';

const VIEW_OPTIONS: { id: EmbedViewId; label: string; hint: string }[] = [
  { id: 'welcome', label: 'Dashboard Overview', hint: 'Full architecture & quick actions' },
  { id: 'review', label: 'Footage Review & Overlay', hint: 'Interactive video + telemetry canvas' },
  { id: 'route', label: 'Carrier Coverage Map', hint: 'GPX route + Liang–Barsky clipping' },
  { id: 'gallery', label: 'Extracted Frames Gallery', hint: 'Quality-gated frame proof grid' },
  { id: 'configure', label: 'Pipeline Configuration', hint: 'Live quality-gate impact builder' },
  { id: 'cloud', label: 'Vertex AI Job Spec Builder', hint: 'Local cloud job manifest generator' },
];

export const EmbedSettingsScreen: React.FC<EmbedSettingsScreenProps> = ({
  onBack,
  consent,
  onOpenLegal,
  onStartChromelessPreview,
}) => {
  const defaultOrigin =
    typeof window !== 'undefined' && window.location.origin
      ? `${window.location.origin}${window.location.pathname === '/' ? '' : window.location.pathname}`
      : 'https://your-deployed-dashcam-app.example';

  const [options, setOptions] = useState<EmbedBuilderOptions>({
    baseUrl: defaultOrigin,
    chromeless: true,
    view: 'review',
    autoRun: false,
    showEmbedBar: false,
    sizing: '760',
    borderStyle: 'subtle',
  });

  const [snippetTab, setSnippetTab] = useState<SnippetTab>('html');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedKey) return;
    const t = setTimeout(() => setCopiedKey(null), 2000);
    return () => clearTimeout(t);
  }, [copiedKey]);

  const htmlSnippet = buildHtmlIframeSnippet(options);
  const markdownSnippet = buildGitHubPagesMarkdownSnippet(options);
  const directUrl = buildEmbedDemoUrl(options);

  const activeSnippet =
    snippetTab === 'html' ? htmlSnippet : snippetTab === 'markdown' ? markdownSnippet : directUrl;

  const handleCopySnippet = async () => {
    const ok = await copyTextSafely(activeSnippet);
    setCopiedKey(ok ? snippetTab : 'error');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[#8b949e] hover:text-[#58a6ff] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </button>

      {/* Portfolio Embed Configurator */}
      <div className="rounded-2xl bg-[#161b22] border border-[#30363d] p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#30363d] pb-5">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#58a6ff]/15 text-[#58a6ff] border border-[#58a6ff]/30 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">GitHub Pages Portfolio Embed</h2>
              <p className="text-xs text-[#8b949e] mt-0.5">
                Configure a clean, chromeless iframe demo for your personal GitHub Pages site or
                Jekyll project write-up.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onStartChromelessPreview(options.view, options.autoRun, options.showEmbedBar)
            }
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#58a6ff] text-[#04121f] font-semibold text-xs sm:text-sm hover:bg-[#79b8ff] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Chromeless Mode</span>
          </button>
        </div>

        {/* Configuration Controls */}
        <div className="space-y-5">
          {/* Deployed Base URL */}
          <div>
            <label
              htmlFor="embed-base-url"
              className="block text-xs font-medium text-[#8b949e] mb-1.5"
            >
              Deployed App URL (used as iframe <code className="font-mono">src</code>)
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-[#8b949e] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="embed-base-url"
                type="url"
                value={options.baseUrl}
                onChange={(e) => setOptions((prev) => ({ ...prev, baseUrl: e.target.value }))}
                placeholder="https://ikram-c.github.io/cloud-dashcam"
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl pl-9 pr-3 py-2 text-base sm:text-xs font-mono focus:border-[#58a6ff] focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-[#8b949e] mt-1">
              Defaults to this app&apos;s current URL. Replace with your shared or custom domain URL
              before publishing to GitHub Pages.
            </p>
          </div>

          {/* Starting Screen, Height & Border */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="embed-start-view"
                className="block text-xs font-medium text-[#8b949e] mb-1.5"
              >
                Initial Demo Screen
              </label>
              <select
                id="embed-start-view"
                value={options.view}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, view: e.target.value as EmbedViewId }))
                }
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs focus:border-[#58a6ff] focus:outline-none"
              >
                {VIEW_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="embed-sizing"
                className="block text-xs font-medium text-[#8b949e] mb-1.5"
              >
                Embed Container Size
              </label>
              <select
                id="embed-sizing"
                value={options.sizing}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    sizing: e.target.value as EmbedBuilderOptions['sizing'],
                  }))
                }
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs focus:border-[#58a6ff] focus:outline-none"
              >
                <option value="640">Compact (640px height)</option>
                <option value="760">Standard Portfolio (760px height)</option>
                <option value="860">Tall Showcase (860px height)</option>
                <option value="aspect-16-9">Responsive 16:9 Wrapper</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="embed-border"
                className="block text-xs font-medium text-[#8b949e] mb-1.5"
              >
                Frame Border Style
              </label>
              <select
                id="embed-border"
                value={options.borderStyle}
                onChange={(e) =>
                  setOptions((prev) => ({
                    ...prev,
                    borderStyle: e.target.value as 'subtle' | 'none',
                  }))
                }
                className="w-full min-h-[44px] bg-[#0d1117] text-[#e6edf3] border border-[#30363d] rounded-xl px-3 py-2 text-base sm:text-xs focus:border-[#58a6ff] focus:outline-none"
              >
                <option value="subtle">Subtle Dark Hairline (1px)</option>
                <option value="none">Borderless Flush Embed</option>
              </select>
            </div>
          </div>

          {/* Toggle Switches */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={options.chromeless}
              onClick={() => setOptions((prev) => ({ ...prev, chromeless: !prev.chromeless }))}
              className={`min-h-[68px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                options.chromeless
                  ? 'bg-[#1f242c] border-[#58a6ff]/50'
                  : 'bg-[#0d1117] border-[#30363d]'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-[#e6edf3]">Chromeless Mode</div>
                <div className="text-[11px] text-[#8b949e] mt-0.5">
                  Hides header, footer &amp; mobile nav (<code className="font-mono">chrome=0</code>)
                </div>
              </div>
              <span
                className={`text-[11px] font-mono shrink-0 ${
                  options.chromeless ? 'text-[#3fb950]' : 'text-[#8b949e]'
                }`}
              >
                {options.chromeless ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={options.autoRun}
              onClick={() => setOptions((prev) => ({ ...prev, autoRun: !prev.autoRun }))}
              className={`min-h-[68px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                options.autoRun
                  ? 'bg-[#1f242c] border-[#58a6ff]/50'
                  : 'bg-[#0d1117] border-[#30363d]'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-[#e6edf3]">Auto-Start Simulation</div>
                <div className="text-[11px] text-[#8b949e] mt-0.5">
                  Begins live pipeline run automatically on embed load
                </div>
              </div>
              <span
                className={`text-[11px] font-mono shrink-0 ${
                  options.autoRun ? 'text-[#3fb950]' : 'text-[#8b949e]'
                }`}
              >
                {options.autoRun ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={options.showEmbedBar}
              onClick={() => setOptions((prev) => ({ ...prev, showEmbedBar: !prev.showEmbedBar }))}
              className={`min-h-[68px] p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                options.showEmbedBar
                  ? 'bg-[#1f242c] border-[#58a6ff]/50'
                  : 'bg-[#0d1117] border-[#30363d]'
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-[#e6edf3]">Subtle Legal / Open Bar</div>
                <div className="text-[11px] text-[#8b949e] mt-0.5">
                  Shows compact corner link for Privacy &amp; Full View
                </div>
              </div>
              <span
                className={`text-[11px] font-mono shrink-0 ${
                  options.showEmbedBar ? 'text-[#3fb950]' : 'text-[#8b949e]'
                }`}
              >
                {options.showEmbedBar ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Copyable Embed Code Output */}
        <div className="space-y-3 pt-2 border-t border-[#30363d]/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0d1117] border border-[#30363d]">
              {(
                [
                  { id: 'html', label: 'HTML <iframe>' },
                  { id: 'markdown', label: 'GitHub Pages / Markdown' },
                  { id: 'url', label: 'Direct Demo URL' },
                ] as { id: SnippetTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSnippetTab(tab.id)}
                  className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    snippetTab === tab.id
                      ? 'bg-[#21262d] text-[#e6edf3]'
                      : 'text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopySnippet}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedKey === snippetTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#3fb950]" />
                  <span>Copied Snippet</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#58a6ff]" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 rounded-xl bg-[#0d1117] border border-[#30363d] text-xs font-mono text-[#e6edf3] overflow-x-auto leading-relaxed">
            {activeSnippet}
          </pre>

          <div className="flex items-start gap-2 text-xs text-[#8b949e]">
            <Sparkles className="w-4 h-4 text-[#58a6ff] shrink-0 mt-0.5" />
            <span>
              In embedded mode (<code className="font-mono text-[#e6edf3]">?embed=1</code>), the
              GDPR consent banner stays quiet automatically so portfolio visitors get an uncluttered
              interactive experience while local storage defaults safely to essential-only.
            </span>
          </div>
        </div>
      </div>

      {/* Legal, GDPR & Compliance Quick Access */}
      <div className="rounded-2xl bg-[#161b22] border border-[#30363d] p-5 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363d] pb-4">
          <div>
            <h3 className="text-base font-bold text-white">Legal, GDPR &amp; Publisher Compliance</h3>
            <p className="text-xs text-[#8b949e] mt-0.5">
              Data Controller: Ikram Choudhury (Individual Developer) · Storage mode:{' '}
              <span className="font-mono text-[#e6edf3]">
                {consent.localPersistence ? 'Local Persistence Allowed' : 'Essential Memory-Only'}
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'privacy' as LegalTabId,
              title: 'Privacy & GDPR',
              desc: 'Art. 13/14 disclosures & road-recording notice',
              icon: ShieldCheck,
              color: 'text-[#3fb950]',
            },
            {
              id: 'terms' as LegalTabId,
              title: 'Terms & Safety',
              desc: 'Driving safety & simulation accuracy disclaimers',
              icon: Scale,
              color: 'text-[#d29922]',
            },
            {
              id: 'consent' as LegalTabId,
              title: 'Storage & Rights',
              desc: 'Consent switch, JSON export & complete erasure',
              icon: Sliders,
              color: 'text-[#58a6ff]',
            },
            {
              id: 'licenses' as LegalTabId,
              title: 'Licenses & A11y',
              desc: 'MIT/ISC credits, papers & WCAG 2.1 AA statement',
              icon: BookOpen,
              color: 'text-[#a371f7]',
            },
          ].map(({ id, title, desc, icon: Icon, color }) => (
            <button
              key={id}
              type="button"
              onClick={() => onOpenLegal(id)}
              className="min-h-[84px] p-4 rounded-xl bg-[#0d1117] hover:bg-[#1f242c] border border-[#30363d] text-left transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Icon className={`w-4 h-4 ${color} shrink-0`} />
                <span>{title}</span>
              </div>
              <p className="text-[11px] text-[#8b949e] leading-relaxed">{desc}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
