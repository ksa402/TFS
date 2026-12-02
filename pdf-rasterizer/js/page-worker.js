/* One rendering worker: opens the PDF itself and renders the pages it is given, off the main thread. */
import * as pdfjs from '../vendor/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;

const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/';

class OffscreenFactory {
  create(width, height) {
    const canvas = new OffscreenCanvas(width, height);
    return { canvas, context: canvas.getContext('2d') };
  }
  reset(target, width, height) {
    target.canvas.width = width;
    target.canvas.height = height;
  }
  destroy(target) {
    target.canvas.width = 0;
    target.canvas.height = 0;
    target.canvas = null;
    target.context = null;
  }
}

// pdf.js' own loaders look at `document`, which does not exist in a worker, so fonts and character maps are fetched here.
async function fetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}
class FontDataFetcher {
  constructor({ baseUrl }) { this.baseUrl = baseUrl; }
  fetch({ filename }) { return fetchBytes(this.baseUrl + filename); }
}
class CMapFetcher {
  constructor({ baseUrl, isCompressed = true }) { this.baseUrl = baseUrl; this.isCompressed = isCompressed; }
  async fetch({ name }) {
    return { cMapData: await fetchBytes(this.baseUrl + name + (this.isCompressed ? '.bcmap' : '')), compressionType: this.isCompressed ? 1 : 0 };
  }
}

// pdf.js only needs filters for high-contrast mode, which a worker never uses.
const noFilters = { addFilter: () => 'none', addHCMFilter: () => 'none', addAlphaFilter: () => 'none', addLuminosityFilter: () => 'none', addHighlightHCMFilter: () => 'none', destroy() {} };

let doc = null;

async function encode(canvas, format) {
  if (format === 'jpeg') {
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
    return { data: new Uint8Array(await blob.arrayBuffer()), filter: 'DCTDecode' };
  }
  const { width, height } = canvas;
  const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2];
  }
  const stream = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
  return { data: new Uint8Array(await new Response(stream).arrayBuffer()), filter: 'FlateDecode' };
}

self.onmessage = async (event) => {
  const m = event.data;
  try {
    if (m.type === 'open') {
      doc = await pdfjs.getDocument({
        data: new Uint8Array(await m.blob.arrayBuffer()),
        canvasFactory: new OffscreenFactory(),
        filterFactory: noFilters,
        useWorkerFetch: false,
        StandardFontDataFactory: FontDataFetcher,
        CMapReaderFactory: CMapFetcher,
        disableFontFace: true, // no DOM in a worker: glyphs are drawn as shapes
        isOffscreenCanvasSupported: true,
        cMapUrl: `${CDN}cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${CDN}standard_fonts/`,
      }).promise;
      self.postMessage({ type: 'opened', pages: doc.numPages });
    } else if (m.type === 'page') {
      const page = await doc.getPage(m.n);
      const base = page.getViewport({ scale: 1 });
      let scale = m.dpi / 72;
      scale = Math.min(scale, m.maxSide / Math.max(base.width, base.height), Math.sqrt(m.maxPixels / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(viewport.width)), Math.max(1, Math.round(viewport.height)));
      const ctx = canvas.getContext('2d', { willReadFrequently: m.format === 'png' });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, intent: 'print' }).promise;
      page.cleanup();
      const { data, filter } = await encode(canvas, m.format);
      self.postMessage({ type: 'page', n: m.n, data, filter, w: canvas.width, h: canvas.height, ptW: base.width, ptH: base.height }, [data.buffer]);
    } else if (m.type === 'close') {
      if (doc) await doc.destroy();
      self.close();
    }
  } catch (err) {
    self.postMessage({ type: 'error', n: m.n, message: (err && err.message ? err.message : String(err)) + ' | ' + String(err && err.stack).slice(0, 400) });
  }
};
