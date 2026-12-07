/**
 * Mobile & WebView-safe clipboard copy and file export helpers.
 * Avoids unhandled promise rejections on iOS WKWebView / restricted contexts
 * and uses the Web Share API when file sharing is available on touch devices.
 */

export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy selection copy
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export type ExportOutcome = 'shared' | 'downloaded' | 'copied' | 'failed';

export async function exportFileSafely(
  filename: string,
  content: string,
  mimeType: string
): Promise<ExportOutcome> {
  const blob = new Blob([content], { type: mimeType });

  // Prefer native share sheet on mobile touch devices if file sharing is supported
  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  if (
    isCoarsePointer &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined'
  ) {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: filename,
          files: [file],
        });
        return 'shared';
      }
    } catch (err) {
      // If user explicitly cancelled the share sheet, treat as graceful completion
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  // Standard browser / desktop download fallback
  try {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'downloaded';
  } catch {
    const copied = await copyTextSafely(content);
    return copied ? 'copied' : 'failed';
  }
}
