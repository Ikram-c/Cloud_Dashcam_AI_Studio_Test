import { EmbedRuntimeConfig, EmbedViewId } from '../types';

const VALID_EMBED_VIEWS = new Set<EmbedViewId>([
  'welcome',
  'configure',
  'processing',
  'review',
  'gallery',
  'route',
  'cloud',
]);

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    // Cross-origin iframe throws SecurityError when accessing window.top
    return true;
  }
}

function parseBoolParam(params: URLSearchParams, keys: string[]): boolean | null {
  for (const key of keys) {
    const raw = params.get(key);
    if (raw === null) continue;
    const norm = raw.trim().toLowerCase();
    if (norm === '1' || norm === 'true' || norm === 'yes') return true;
    if (norm === '0' || norm === 'false' || norm === 'no') return false;
  }
  return null;
}

/**
 * Parses URL query parameters and iframe context so the app can run cleanly
 * embedded inside a static GitHub Pages portfolio site (including chromeless mode).
 */
export function parseEmbedRuntimeConfig(): EmbedRuntimeConfig {
  if (typeof window === 'undefined') {
    return {
      isEmbedded: false,
      chromeless: false,
      initialView: null,
      autoRun: false,
      showEmbedBar: false,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const embedParam = parseBoolParam(params, ['embed']);
  const chromeParam = parseBoolParam(params, ['chrome']);
  const autoRunParam = parseBoolParam(params, ['autoRun', 'autorun']);
  const embedBarParam = parseBoolParam(params, ['embedBar', 'embedbar']);
  const rawView = (params.get('view') || '').trim().toLowerCase() as EmbedViewId;

  const inIframe = isRunningInIframe();
  const isEmbedded = embedParam === true || inIframe;
  const chromeless = chromeParam === false || (embedParam === true && chromeParam !== true);
  const initialView = VALID_EMBED_VIEWS.has(rawView) ? rawView : null;
  const autoRun = autoRunParam === true;
  const showEmbedBar = embedBarParam === true;

  return {
    isEmbedded,
    chromeless,
    initialView,
    autoRun,
    showEmbedBar,
  };
}

export interface EmbedBuilderOptions {
  baseUrl: string;
  chromeless: boolean;
  view: EmbedViewId;
  autoRun: boolean;
  showEmbedBar: boolean;
  sizing: '640' | '760' | '860' | 'aspect-16-9';
  borderStyle: 'subtle' | 'none';
}

export function buildEmbedDemoUrl(options: EmbedBuilderOptions): string {
  const cleanedBase = (options.baseUrl || '').trim().replace(/\/+$/, '') || 'https://your-app-url.example';
  const params = new URLSearchParams();
  params.set('embed', '1');
  params.set('chrome', options.chromeless ? '0' : '1');
  if (options.view && options.view !== 'welcome') {
    params.set('view', options.view);
  }
  if (options.autoRun) {
    params.set('autoRun', '1');
  }
  if (options.showEmbedBar) {
    params.set('embedBar', '1');
  }
  const separator = cleanedBase.includes('?') ? '&' : '?';
  return `${cleanedBase}${separator}${params.toString()}`;
}

export function buildHtmlIframeSnippet(options: EmbedBuilderOptions): string {
  const url = buildEmbedDemoUrl(options);
  const borderCss =
    options.borderStyle === 'subtle'
      ? 'border: 1px solid #30363d; border-radius: 12px;'
      : 'border: 0;';

  if (options.sizing === 'aspect-16-9') {
    return `<div style="position: relative; width: 100%; aspect-ratio: 16 / 9; min-height: 460px; overflow: hidden; background: #0d1117; ${borderCss}">
  <iframe
    src="${url}"
    title="Cloud Optimised DashCam Interactive Demo"
    loading="lazy"
    allow="fullscreen"
    referrerpolicy="strict-origin-when-cross-origin"
    style="position: absolute; inset: 0; width: 100%; height: 100%; border: 0;"
  ></iframe>
</div>`;
  }

  return `<iframe
  src="${url}"
  title="Cloud Optimised DashCam Interactive Demo"
  width="100%"
  height="${options.sizing}"
  loading="lazy"
  allow="fullscreen"
  referrerpolicy="strict-origin-when-cross-origin"
  style="width: 100%; max-width: 1120px; display: block; margin: 0 auto; background: #0d1117; ${borderCss}"
></iframe>`;
}

export function buildGitHubPagesMarkdownSnippet(options: EmbedBuilderOptions): string {
  const html = buildHtmlIframeSnippet(options);
  const directUrl = buildEmbedDemoUrl({ ...options, chromeless: false });
  return `<!-- Cloud Optimised DashCam — Interactive Demo Embed (GitHub Pages / Jekyll) -->
${html}

<p style="text-align: center; font-size: 0.85rem; margin-top: 0.5rem;">
  <a href="${directUrl}" target="_blank" rel="noopener noreferrer">Open full interactive app in a new tab &rarr;</a>
</p>`;
}
