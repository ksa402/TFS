/**
 * File in/out helpers: downloads, the Web Share API with a download fallback,
 * reading user files and loading third-party scripts on demand.
 */

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text, filename, type = 'text/plain') {
  downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), filename);
}

export function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob failed'))), type, quality);
  });
}

/**
 * Share a file through the OS share sheet when supported (phones), otherwise download it.
 * Returns 'shared' | 'downloaded' | 'cancelled'.
 */
export async function shareOrDownload(blob, filename, title = '') {
  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

export function readFileAsText(file) {
  return file.text();
}

export async function readFileAsArrayBuffer(file) {
  return file.arrayBuffer();
}

/** Ask the user for a file. Resolves the File, or null when cancelled. */
export function pickFile(accept = '') {
  return new Promise((resolve) => {
    // iOS Safari, and especially home-screen web apps, can drop the "change"
    // event of an input that is not in the document, so keep it attached
    // (off screen) until the next pick.
    document.querySelector('input[data-file-picker]')?.remove();
    const input = Object.assign(document.createElement('input'), { type: 'file', accept, tabIndex: -1 });
    input.dataset.filePicker = '';
    input.setAttribute('aria-hidden', 'true');
    input.style.cssText = 'position:fixed;top:0;left:-100px;width:1px;height:1px;opacity:0';
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => resolve(null), { once: true });
    document.body.append(input);
    input.click();
  });
}

/** True when the first bytes of the file are "%PDF". */
export async function isPdf(file) {
  if (!file) return false;
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
}

const loadedScripts = new Map();

/** Load a classic script once (used for pdf.js / jsPDF, which are only needed on demand). */
export function loadScript(src) {
  if (!loadedScripts.has(src)) {
    loadedScripts.set(
      src,
      new Promise((resolve, reject) => {
        const script = Object.assign(document.createElement('script'), { src, async: true });
        script.onload = resolve;
        script.onerror = () => {
          loadedScripts.delete(src);
          reject(new Error(`Failed to load ${src}`));
        };
        document.head.append(script);
      }),
    );
  }
  return loadedScripts.get(src);
}

/** Copy text to the clipboard. Resolves true on success. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = Object.assign(document.createElement('textarea'), { value: text });
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}
