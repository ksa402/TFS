import { PdfBuilder } from '../../assets/js/pdf-writer.js';

const $ = (id) => document.getElementById(id);
const pdfjsLib = window.pdfjsLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.worker.min.js';

const DPI_PRESETS = [72, 150, 200, 300, 400, 600];
const MAX_PIXELS = 100e6;
const MAX_SIDE = 16000;

let items = [];
let nextId = 1;
let running = false;
let cancelled = false;

const settings = () => {
  const sel = $('dpi').value;
  const custom = Math.min(1200, Math.max(30, parseInt($('dpi-custom').value, 10) || 200));
  return {
    dpi: sel === 'custom' ? custom : parseInt(sel, 10),
    format: document.querySelector('input[name="format"]:checked').value,
  };
};

const mb = (bytes) => (bytes / 1048576).toFixed(1);
const baseName = (name) => name.replace(/\.pdf$/i, '');

/* ---------- Settings controls ---------- */

function fillDpiSelect(select, withDefault, keep) {
  const prev = keep ?? select.value;
  select.innerHTML = '';
  const add = (value, text) => select.append(new Option(text, value));
  if (withDefault) add('', TFS.t('defaultDpi', { n: settings().dpi }));
  for (const d of DPI_PRESETS) add(String(d), TFS.t('dpi' + d));
  if (!withDefault) add('custom', TFS.t('dpiCustom'));
  select.value = [...select.options].some((o) => o.value === prev) ? prev : (withDefault ? '' : '200');
}

/* ---------- File list ---------- */

async function addFiles(fileList) {
  const files = [...fileList].filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
  if (!files.length) return showError(TFS.t('pdfOnly'));
  showError('');
  for (const file of files) {
    const item = { id: nextId++, file, pages: 0, dpi: '', state: 'queued', done: 0, blob: null, message: '' };
    try {
      const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      item.pages = doc.numPages;
      doc.destroy();
    } catch {
      showError(TFS.t('unreadable', { name: file.name }));
      continue;
    }
    items.push(item);
  }
  render();
}

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
}

function statusText(it) {
  switch (it.state) {
    case 'queued': return TFS.t('ready');
    case 'working': return TFS.t('pageProgress', { n: it.done, total: it.pages });
    case 'merging': return TFS.t('m_merging');
    case 'done': return `${TFS.t('m_done', { s: it.seconds, p: it.rate })} · ${TFS.t('newSize', { n: mb(it.blob.size) })}`;
    case 'cancelled': return TFS.t('m_cancelled');
    case 'error': return TFS.t('m_error', { x: it.message });
  }
  return '';
}

function render() {
  const list = $('files');
  $('workspace').hidden = !items.length;
  list.innerHTML = '';
  for (const it of items) list.append(buildRow(it));
  const pages = items.reduce((s, i) => s + i.pages, 0);
  const size = items.reduce((s, i) => s + i.file.size, 0);
  $('summary').textContent = TFS.t('summary', { files: items.length, pages, size: mb(size) });
  $('start').hidden = running;
  $('cancel').hidden = !running;
  $('clear').disabled = running;
  $('zip').hidden = running || items.filter((i) => i.blob).length < 2;
  $('start').disabled = !items.some((i) => i.state !== 'done');
}

function buildRow(it) {
  const row = document.createElement('div');
  row.className = 'rz-file' + (it.state === 'done' ? ' rz-file--done' : '') + (it.state === 'error' ? ' rz-file--error' : '');
  row.dataset.id = it.id;

  const info = document.createElement('div');
  const name = document.createElement('div');
  name.className = 'rz-file__name';
  name.dir = 'auto';
  name.textContent = it.file.name;
  const meta = document.createElement('div');
  meta.className = 'rz-file__meta';
  meta.textContent = `${TFS.t('pages', { n: it.pages })} · ${mb(it.file.size)} MB`;
  info.append(name, meta);

  const tools = document.createElement('div');
  tools.className = 'rz-file__tools';
  const sel = document.createElement('select');
  sel.className = 'select';
  sel.disabled = running;
  fillDpiSelect(sel, true, it.dpi);
  sel.addEventListener('change', () => { it.dpi = sel.value; it.state = it.state === 'done' ? 'queued' : it.state; it.blob = null; render(); });
  tools.append(sel);

  if (it.blob) {
    const dl = document.createElement('button');
    dl.className = 'btn btn--sm btn--primary';
    dl.type = 'button';
    dl.textContent = TFS.t('download');
    dl.addEventListener('click', () => save(it));
    tools.append(dl);
  }
  const rm = document.createElement('button');
  rm.className = 'btn btn--sm btn--ghost';
  rm.type = 'button';
  rm.textContent = TFS.t('delete');
  rm.disabled = running;
  rm.addEventListener('click', () => { items = items.filter((x) => x !== it); render(); });
  tools.append(rm);

  const status = document.createElement('div');
  status.className = 'rz-file__status';
  status.dataset.role = 'status';
  status.textContent = statusText(it);

  row.append(info, tools);
  if (it.state === 'working' || it.state === 'merging') {
    const bar = document.createElement('div');
    bar.className = 'progress';
    bar.innerHTML = '<div class="progress__bar" data-role="bar"></div>';
    bar.firstChild.style.width = `${Math.round((it.done / it.pages) * 100)}%`;
    row.append(bar);
  }
  row.append(status);
  return row;
}

function updateProgress(it) {
  const row = $('files').querySelector(`[data-id="${it.id}"]`);
  if (!row) return;
  const bar = row.querySelector('[data-role="bar"]');
  if (bar) bar.style.width = `${Math.round((it.done / it.pages) * 100)}%`;
  row.querySelector('[data-role="status"]').textContent = statusText(it);
}

/* ---------- Conversion ---------- */

async function encodePage(canvas, format) {
  if (format === 'jpeg') {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    return { data: new Uint8Array(await blob.arrayBuffer()), filter: 'DCTDecode' };
  }
  // Lossless: raw RGB, zlib-compressed.
  const { width, height } = canvas;
  const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2];
  }
  const stream = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
  return { data: new Uint8Array(await new Response(stream).arrayBuffer()), filter: 'FlateDecode' };
}

const PARALLEL_SUPPORTED = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof CompressionStream !== 'undefined';
let parallelWorks = PARALLEL_SUPPORTED;

/** How many workers to use: most of the processor cores, fewer for huge files (each worker holds a copy). */
function workerCount(file, pages) {
  let n = Math.max(1, (navigator.hardwareConcurrency || 4) - 1);
  const size = file.size / 1048576;
  if (size > 300) n = Math.min(n, 2);
  else if (size > 100) n = Math.min(n, 3);
  else if (size > 40) n = Math.min(n, 5);
  return Math.max(1, Math.min(n, 10, pages));
}

/** Renders the pages on several workers at once. Resolves with the encoded pages, in order. */
function renderParallel(it, opts, dpi) {
  const count = workerCount(it.file, it.pages);
  const workers = [];
  const results = new Array(it.pages);
  let next = 1;
  let finished = 0;
  let over = false;
  const stop = () => workers.forEach((w) => { try { w.postMessage({ type: 'close' }); } catch { /* already gone */ } setTimeout(() => w.terminate(), 100); });
  return new Promise((resolve, reject) => {
    const fail = (err) => { if (over) return; over = true; stop(); reject(err); };
    const feed = (w) => {
      if (cancelled) return fail(Object.assign(new Error('cancelled'), { cancelled: true }));
      if (next <= it.pages) w.postMessage({ type: 'page', n: next++, dpi, format: opts.format, maxSide: MAX_SIDE, maxPixels: MAX_PIXELS });
    };
    for (let i = 0; i < count; i++) {
      let w;
      try { w = new Worker(new URL('./page-worker.js', import.meta.url), { type: 'module' }); } catch (err) { return fail(err); }
      workers.push(w);
      w.onerror = () => fail(new Error('worker'));
      w.onmessage = (event) => {
        const m = event.data;
        if (m.type === 'opened') feed(w);
        else if (m.type === 'error') fail(new Error(m.message));
        else if (m.type === 'page') {
          results[m.n - 1] = m;
          it.done = ++finished;
          updateProgress(it);
          if (finished === it.pages) { over = true; stop(); resolve(results); } else feed(w);
        }
      };
      w.postMessage({ type: 'open', blob: it.file });
    }
  });
}

async function renderSerial(it, opts, dpi, builder) {
  const doc = await pdfjsLib.getDocument({ data: await it.file.arrayBuffer() }).promise;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: opts.format === 'png' });
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      if (cancelled) return false;
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      let scale = dpi / 72;
      scale = Math.min(scale, MAX_SIDE / Math.max(base.width, base.height), Math.sqrt(MAX_PIXELS / (base.width * base.height)));
      const viewport = page.getViewport({ scale });
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, intent: 'print' }).promise; // 'print' avoids requestAnimationFrame, so it keeps running in a background tab
      page.cleanup();
      const { data, filter } = await encodePage(canvas, opts.format);
      builder.addPage(data, canvas.width, canvas.height, base.width, base.height, filter);
      it.done = n;
      updateProgress(it);
    }
    return true;
  } finally {
    canvas.width = canvas.height = 0;
    doc.destroy();
  }
}

async function convert(it, opts) {
  const dpi = it.dpi ? parseInt(it.dpi, 10) : opts.dpi;
  const started = performance.now();
  it.state = 'working'; it.done = 0; it.blob = null;
  render();

  const builder = new PdfBuilder();
  let rendered = false;
  if (parallelWorks) {
    try {
      const pages = await renderParallel(it, opts, dpi);
      for (const m of pages) builder.addPage(m.data, m.w, m.h, m.ptW, m.ptH, m.filter);
      rendered = true;
    } catch (err) {
      if (err.cancelled) { it.state = 'cancelled'; return; }
      console.warn('Multi-core rendering failed, using the main thread instead.', err);
      parallelWorks = false;
      it.done = 0;
    }
  }
  if (!rendered && !(await renderSerial(it, opts, dpi, builder))) { it.state = 'cancelled'; return; }

  it.state = 'merging';
  updateProgress(it);
  it.blob = builder.build();
  const seconds = (performance.now() - started) / 1000;
  it.seconds = seconds.toFixed(1);
  it.rate = (it.pages / Math.max(seconds, 0.001)).toFixed(1);
  it.state = 'done';
}

async function startAll() {
  if (running) return;
  running = true; cancelled = false;
  showError('');
  const opts = settings();
  render();
  let failed = false;
  for (const it of items) {
    if (it.state === 'done') continue;
    if (cancelled) break;
    try {
      await convert(it, opts);
    } catch (err) {
      console.error(err);
      it.state = 'error';
      it.message = err && err.message ? err.message : String(err);
      failed = true;
    }
    render();
  }
  running = false;
  for (const it of items) if (it.state === 'working' || it.state === 'merging') it.state = 'cancelled';
  render();
  if (cancelled) showError(TFS.t('cancelledToast'));
  else if (failed) showError(TFS.t('someErr'));
}

/* ---------- Downloads ---------- */

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

const outName = (it) => `${baseName(it.file.name)}-${TFS.t('convertedName')}.pdf`;
const save = (it) => download(it.blob, outName(it));

async function saveZip() {
  const zip = new JSZip();
  const used = new Set();
  for (const it of items.filter((i) => i.blob)) {
    let name = outName(it);
    for (let k = 2; used.has(name); k++) name = outName(it).replace(/\.pdf$/, ` (${k}).pdf`);
    used.add(name);
    zip.file(name, it.blob);
  }
  download(await zip.generateAsync({ type: 'blob', compression: 'STORE' }), 'pdf-flattened.zip');
}

/* ---------- Wiring ---------- */

const drop = $('dropzone');
$('file-input').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('dropzone--over'); }));
['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('dropzone--over'); }));
drop.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input').click(); } });

// Changing quality settings makes finished files out of date, so they convert again.
function invalidate() {
  if (running) return;
  for (const it of items) if (it.state === 'done') { it.state = 'queued'; it.blob = null; }
  render();
}
$('dpi').addEventListener('change', () => { $('dpi-custom').hidden = $('dpi').value !== 'custom'; invalidate(); });
$('dpi-custom').addEventListener('input', invalidate);
document.querySelectorAll('input[name="format"]').forEach((r) => r.addEventListener('change', invalidate));
$('start').addEventListener('click', startAll);
$('cancel').addEventListener('click', () => { cancelled = true; });
$('zip').addEventListener('click', saveZip);
$('clear').addEventListener('click', () => { items = []; showError(''); render(); });

TFS.onLang(() => {
  fillDpiSelect($('dpi'), false);
  document.title = `${TFS.t('pageTitle')} · TFS`;
  document.querySelector('meta[name="description"]').content = TFS.t('pageDescription');
  render();
});
