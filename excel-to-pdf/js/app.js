import { readWorkbook } from './model.js';
import { usedSymbols, SYMBOL_FONT } from './symbol-fonts.js';
import { planSheet, drawPage, measureSheet } from './render.js';
import { PdfBuilder } from '../../assets/js/pdf-writer.js';

const $ = (id) => document.getElementById(id);
const MM_TO_PT = 72 / 25.4;

// Every visit starts from these defaults; nothing is remembered between visits.
const opts = { fit: 'page', orientation: 'auto', paper: 'a4', margin: 7, dpi: 800, center: true, repeat: false, gridlines: false, lossless: true, printArea: false, arabicDigits: false };
const FIT_MODES = ['width', 'height', 'page', 'actual'];

let currentFile = null;
let workbook = null;
let selected = new Set();
let pageList = [];
let previewIndex = 0;
let busy = false;
let fileName = '';

/* ---------------------------------------------------------------- options -- */

function renderFitOptions() {
  const box = $('fit-options');
  box.replaceChildren();
  for (const mode of FIT_MODES) {
    const label = document.createElement('label');
    label.className = 'xl-fit';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'fit';
    input.value = mode;
    input.checked = opts.fit === mode;
    const text = document.createElement('div');
    const title = document.createElement('b');
    title.textContent = TFS.t(`fit_${mode}`);
    const hint = document.createElement('span');
    hint.textContent = TFS.t(`fit_${mode}_hint`);
    text.append(title, hint);
    label.append(input, text);
    box.append(label);
  }
}

function syncControls() {
  $('dpi').value = opts.dpi;
  $('dpi-value').textContent = `${opts.dpi} DPI`;
  for (const name of ['orientation', 'paper', 'margin']) {
    for (const input of document.querySelectorAll(`input[name="${name}"]`)) input.checked = String(opts[name]) === input.value;
  }
  for (const name of ['center', 'repeat', 'gridlines', 'lossless', 'printArea', 'arabicDigits']) $(name).checked = opts[name];
}

$('dpi').addEventListener('input', (event) => {
  opts.dpi = Number(event.target.value);
  $('dpi-value').textContent = `${opts.dpi} DPI`;
});

document.addEventListener('change', (event) => {
  const el = event.target;
  if (!(el instanceof HTMLInputElement)) return;
  if (el.type === 'radio' && el.name in opts) {
    opts[el.name] = el.name === 'margin' ? Number(el.value) : el.value;
    refresh();
  } else if (el.type === 'checkbox' && el.id === 'printArea') {
    opts.printArea = el.checked;
    load(currentFile); // the sheet has to be read again, with or without its print area
  } else if (el.type === 'checkbox' && el.id in opts) {
    opts[el.id] = el.checked;
    refresh();
  }
});

/* ------------------------------------------------------------------ sheets -- */

function renderSheets() {
  const box = $('sheets');
  box.replaceChildren();
  workbook.sheets.forEach((sheet, index) => {
    const label = document.createElement('label');
    label.className = 'check xl-sheet';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = selected.has(index);
    input.addEventListener('change', () => {
      if (input.checked) selected.add(index);
      else selected.delete(index);
      refresh();
    });
    const name = document.createElement('span');
    name.textContent = sheet.name;
    const info = document.createElement('small');
    info.textContent = TFS.t('sheetInfo', { rows: sheet.nR, cols: sheet.nC });
    label.append(input, name, info);
    box.append(label);
  });
  $('sheets-card').hidden = workbook.sheets.length < 2;
}

/* --------------------------------------------------------------- preview -- */

function buildPages() {
  pageList = [];
  let scaleMin = 1;
  workbook.sheets.forEach((sheet, index) => {
    if (!selected.has(index)) return;
    const plan = planSheet(measureSheet(sheet), opts);
    scaleMin = Math.min(scaleMin, plan.scale);
    pageList.push(...plan.pages);
  });
  return scaleMin;
}

function drawPreview() {
  const page = pageList[previewIndex];
  const canvas = $('preview');
  if (!page) {
    canvas.width = canvas.height = 0;
    $('page-label').textContent = '';
    return;
  }
  drawPage(canvas, page, 80, opts);
  $('page-label').textContent = TFS.t('pageOf', { n: previewIndex + 1, total: pageList.length });
  $('prev').disabled = previewIndex === 0;
  $('next').disabled = previewIndex >= pageList.length - 1;
}

let timer = 0;
function refresh() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!workbook) return;
    const scale = buildPages();
    previewIndex = Math.min(previewIndex, Math.max(0, pageList.length - 1));
    $('summary').textContent = pageList.length ? TFS.t('summary', { pages: pageList.length, scale: Math.round(scale * 100) }) : '';
    $('convert').disabled = busy || !pageList.length;
    drawPreview();
  }, 60);
}

$('prev').addEventListener('click', () => { previewIndex = Math.max(0, previewIndex - 1); drawPreview(); });
$('next').addEventListener('click', () => { previewIndex = Math.min(pageList.length - 1, previewIndex + 1); drawPreview(); });

/* --------------------------------------------------------------- loading -- */

function showError(key) {
  $('error').hidden = !key;
  if (key) $('error').textContent = TFS.t(key);
}

async function load(file) {
  if (!file) return;
  showError(null);
  $('workspace').hidden = true;
  $('status').textContent = '';
  try {
    currentFile = file;
    const result = await readWorkbook(file, { printArea: opts.printArea });
    // pictures from symbol fonts are drawn with a web font: fetch the glyphs this file uses before drawing
    if (usedSymbols.size && document.fonts) {
      try { await document.fonts.load(`20px "${SYMBOL_FONT}"`, [...usedSymbols].join('')); } catch { /* drawn with a system font instead */ }
    }
    if (!result.sheets.length) return showError('emptyFile');
    workbook = result;
    selected = new Set(result.sheets.map((_, i) => i));
    previewIndex = 0;
    fileName = file.name;
    $('drop-title').textContent = fileName;
    $('workspace').hidden = false;
    $('print-area-row').hidden = !result.sheets.some((sheet) => sheet.hasPrintArea);
    renderSheets();
    refresh();
  } catch (error) {
    console.error(error);
    showError(error.message === 'format' ? 'badFormat' : 'readError');
  }
}

const zone = $('dropzone');
$('file-input').addEventListener('change', (e) => load(e.target.files[0]));
zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dropzone--over'); });
zone.addEventListener('dragleave', () => zone.classList.remove('dropzone--over'));
zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('dropzone--over'); load(e.dataTransfer.files[0]); });
zone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input').click(); } });

/* ------------------------------------------------------------ conversion -- */

const tick = () => new Promise((resolve) => setTimeout(resolve));
const MAX_PIXELS = 130e6;

/** Lossless page image: raw RGB, compressed in bands so even very large pages stay light on memory. */
async function encodeLossless(canvas) {
  const { width, height } = canvas;
  const ctx = canvas.getContext('2d');
  const stream = new CompressionStream('deflate');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();
  const chunks = [];
  const reading = (async () => {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
  })();
  const band = 128;
  for (let y = 0; y < height; y += band) {
    const h = Math.min(band, height - y);
    const rgba = ctx.getImageData(0, y, width, h).data;
    const rgb = new Uint8Array(width * h * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2];
    }
    await writer.write(rgb);
  }
  await writer.close();
  await reading;
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

async function convert() {
  if (busy || !pageList.length) return;
  busy = true;
  $('convert').disabled = true;
  $('progress').hidden = false;
  const pdf = new PdfBuilder();
  const canvas = document.createElement('canvas');
  try {
    for (let i = 0; i < pageList.length; i++) {
      const page = pageList[i];
      $('status').textContent = TFS.t('working', { n: i + 1, total: pageList.length });
      $('bar').style.width = `${(i / pageList.length) * 100}%`;
      await tick();
      // very large pages are drawn at a slightly lower resolution so the browser does not run out of memory
      const dpi = Math.min(opts.dpi, 96 * Math.sqrt(MAX_PIXELS / (page.W * page.H)));
      drawPage(canvas, page, dpi, opts);
      let bytes;
      let filter = 'DCTDecode';
      if (opts.lossless) {
        bytes = await encodeLossless(canvas);
        filter = 'FlateDecode';
      } else {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
        bytes = new Uint8Array(await blob.arrayBuffer());
      }
      pdf.addPage(bytes, canvas.width, canvas.height, (page.W / 96) * 25.4 * MM_TO_PT, (page.H / 96) * 25.4 * MM_TO_PT, filter);
    }
    $('bar').style.width = '100%';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(pdf.build());
    link.download = `${workbook.name}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    $('status').textContent = TFS.t('done');
  } catch (error) {
    console.error(error);
    $('status').textContent = TFS.t('convertFailed');
  } finally {
    busy = false;
    $('progress').hidden = true;
    $('convert').disabled = false;
  }
}
$('convert').addEventListener('click', convert);

TFS.onLang(() => {
  $('drop-title').textContent = workbook ? fileName : TFS.t('choose');
  renderFitOptions();
  syncControls();
  if (workbook) {
    renderSheets();
    refresh();
  }
});
