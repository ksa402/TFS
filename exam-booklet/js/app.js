/**
 * Exam print preparation: a 3 or 4 page exam PDF becomes a folded Arabic A3
 * booklet, with optional page numbers, a black edge frame and several copies.
 * The file is processed in the browser (engine.js) and previewed
 * with pdf.js from the very PDF that gets downloaded.
 */
import { $, $$, h, icon, render, debounce } from './core/dom.js';
import { downloadBlob, isPdf, loadScript, pickFile } from './core/files.js';
import { bindLatinDigits, parseNumber } from './core/digits.js';
import { storage } from './core/storage.js';
import { alertDialog, showDialog, toast } from './core/ui.js';
import { buildExam, inspectExam, warmExamEngine } from './engine.js';
import { MODES, PROGRAMS, modeName, printSettings, printShots } from './guide.js';

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const STORE = 'examPrint.v2';
const SHARP_WIDTH = 1400; // pixels across an A4 page in the enlarged preview
const MAX_COPIES = 500;
const NUMBER_SIZES = { small: 10, medium: 12, large: 15 }; // points
const LABEL_SCALE = 16; // number images: pixels per point
const MM_PER_SCALE_STEP = 210 / 200; // frame thickness per 1 % the page gives up on A4

const DEFAULTS = {
  digits: 'none',
  position: 'bottom-center',
  start: 1,
  size: 'medium',
  numberBlank: true,
  frame: 'none',
  customFrame: 99.7,
  mode: 'sheets-long',
  program: 'chrome',
};

const settings = { ...DEFAULTS, ...storage.get(STORE, {}) };
// These choices change what gets printed, so every visit starts from their defaults.
for (const key of ['digits', 'frame', 'mode']) settings[key] = DEFAULTS[key];
if (!MODES[settings.mode]) settings.mode = DEFAULTS.mode;
if (!PROGRAMS[settings.program]) settings.program = DEFAULTS.program;

let source = null; // { name, buffer, pages }
let copies = 1;
// 'rtl' Arabic, 'ltr' English. Never saved: a forgotten choice would misprint the next exam.
let direction = 'rtl';
let version = 0; // newest preview request; older results are dropped
let shownName = ''; // the chosen file's name, shown in the drop zone

const pageName = (i) => TFS.t('pageN', { n: i + 1 });

/* ------------------------------------------------------------ page numbers -- */

const arabicDigits = (text) => text.replace(/[0-9]/g, (d) => String.fromCharCode(0x0660 + Number(d)));

function base64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Draw one page number with the browser's fonts; the engine places it as an image. */
async function numberLabel(text) {
  const px = NUMBER_SIZES[settings.size] * LABEL_SCALE;
  const font = `600 ${px}px "IBM Plex Sans Arabic", Tahoma, Arial, sans-serif`;
  try {
    await document.fonts.load(font, text);
  } catch { /* the fallback font draws it */ }
  const canvas = document.createElement('canvas');
  let context = canvas.getContext('2d');
  context.font = font;
  // The same height for every number, so they share one baseline.
  const reference = context.measureText(settings.digits === 'arabic' ? arabicDigits('0123456789') : '0123456789');
  const measured = context.measureText(text);
  const ascent = Math.ceil(reference.actualBoundingBoxAscent) + 2;
  canvas.width = Math.ceil(measured.width) + 8;
  canvas.height = ascent + Math.ceil(reference.actualBoundingBoxDescent) + 2;
  context = canvas.getContext('2d', { willReadFrequently: true });
  context.font = font;
  context.direction = 'ltr';
  context.textAlign = 'left';
  context.fillText(text, 4, ascent);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const alpha = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < alpha.length; i += 1) alpha[i] = data[i * 4 + 3];
  return {
    width: canvas.width / LABEL_SCALE,
    height: canvas.height / LABEL_SCALE,
    pixelWidth: canvas.width,
    pixelHeight: canvas.height,
    alpha: base64(alpha),
  };
}

function frameScale() {
  if (settings.frame === 'none') return null;
  return Number(settings.frame === 'custom' ? settings.customFrame : settings.frame);
}

async function buildOptions(mode, count = 1) {
  let labels = null;
  if (settings.digits !== 'none') {
    labels = await Promise.all(
      [0, 1, 2, 3].map((index) => {
        if (index >= source.pages && !settings.numberBlank) return null;
        const text = String(settings.start + index);
        return numberLabel(settings.digits === 'arabic' ? arabicDigits(text) : text);
      }),
    );
  }
  const [v, side] = settings.position.split('-');
  return { mode, direction, copies: count, scale: frameScale(), labels, position: { v, h: side } };
}

/* ---------------------------------------------------------------- previews -- */

async function renderPages(bytes, width, only = 0) {
  await loadScript(PDFJS);
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  // The fonts come from the user's file: never let pdf.js turn them into code.
  const task = window.pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false });
  try {
    const document_ = await task.promise;
    const canvases = [];
    for (let n = only || 1; n <= (only || document_.numPages); n += 1) {
      const page = await document_.getPage(n);
      const base = page.getViewport({ scale: 1 });
      // A3 pages get twice the pixels of A4 ones, so both stay sharp.
      const viewport = page.getViewport({ scale: (width * (base.width > base.height ? 2 : 1)) / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      // The "print" intent does not wait for animation frames, which stop in a hidden tab.
      await page.render({ canvasContext: canvas.getContext('2d'), viewport, intent: 'print' }).promise;
      if (!only) {
        // The enlarged preview is drawn the first time it is asked for.
        let sharp;
        canvas.sharp = () => (sharp ??= renderPages(bytes, SHARP_WIDTH, n).then(([large]) => large));
      }
      canvases.push(canvas);
    }
    return canvases;
  } finally {
    task.destroy();
  }
}

function copyOf(canvas) {
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  return copy;
}

/** Show the quick copy at once, then swap in the sharp one when it is drawn. */
function enlarged(canvas) {
  const box = h('div', { class: 'exam-large' }, copyOf(canvas));
  canvas
    .sharp()
    .then((large) => box.replaceChildren(copyOf(large)))
    .catch((error) => console.error(error));
  return box;
}

let hover; // { timer, panel } of the preview that follows the mouse

function hideHover() {
  clearTimeout(hover?.timer);
  hover?.panel?.remove();
  hover = undefined;
}

/** A large preview beside the page under the mouse, on the side with more room. */
function showHover(canvas, target) {
  hideHover();
  if (!matchMedia('(hover: hover) and (pointer: fine) and (min-width: 700px)').matches) return;
  const current = {};
  current.timer = setTimeout(() => {
    const rect = target.getBoundingClientRect();
    const ratio = canvas.width / canvas.height;
    const rightRoom = innerWidth - rect.right;
    const room = Math.max(rect.left, rightRoom) - 24;
    const width = Math.min(Math.max(room, 480), (innerHeight - 24) * ratio, innerWidth - 24);
    const panel = h('div', { class: 'exam-hover', 'aria-hidden': 'true' }, enlarged(canvas));
    panel.style.width = `${width}px`;
    panel.style.top = `${Math.max(12, (innerHeight - width / ratio) / 2)}px`;
    panel.style[rightRoom > rect.left ? 'right' : 'left'] = '12px';
    document.body.append(panel);
    current.panel = panel;
  }, 120);
  hover = current;
}

/** The whole page as large as the screen allows; another tap shows it full size. */
function openViewer(canvas, label) {
  hideHover();
  const view = enlarged(canvas);
  view.addEventListener('click', () => view.classList.toggle('exam-large--full'));
  const dialog = showDialog({ title: TFS.t('viewerTitle', { label }), wide: true, body: view });
  dialog.classList.add('exam-viewer');
}

/** A preview that enlarges under the mouse and opens on tap. */
function thumb(canvas, label) {
  const shown = copyOf(canvas);
  shown.setAttribute('aria-hidden', 'true');
  const button = h('button', { class: 'exam-thumb', type: 'button', 'aria-label': TFS.t('zoom', { label }) }, shown);
  button.addEventListener('click', () => openViewer(canvas, label));
  button.addEventListener('mouseenter', () => showHover(canvas, button));
  button.addEventListener('mouseleave', hideHover);
  return button;
}

addEventListener('scroll', hideHover, { passive: true });

const figure = (content, caption, extra = null) =>
  h('figure', { class: 'exam-figure' }, content, h('figcaption', {}, caption, extra));

function showPages(pages) {
  hideHover();
  render(
    $('#pages-preview'),
    pages.map((canvas, i) =>
      figure(
        thumb(canvas, pageName(i)),
        pageName(i),
        i >= source.pages ? h('span', { class: 'badge badge--warning' }, TFS.t('blank')) : null,
      ),
    ),
  );
  const cell = (i) => thumb(pages[i], pageName(i));
  const english = direction === 'ltr';
  render(
    $('#booklet-preview'),
    figure(h('div', { class: 'exam-booklet__page' }, cell(0)), TFS.t(english ? 'coverL' : 'coverR')),
    // Shown in reading order: the boxes take the booklet's own direction.
    figure(h('div', { class: 'exam-booklet__spread' }, cell(1), cell(2)), TFS.t(english ? 'insideL' : 'insideR')),
    figure(h('div', { class: 'exam-booklet__page' }, cell(3)), TFS.t('backCover')),
  );
}

function fileCaption(slots, index) {
  const sheets = MODES[settings.mode].sheets;
  if (sheets) {
    const side = TFS.t(index === 0 ? 'sideFront' : 'sideBack');
    return `${side}${slots[0][1] ? TFS.t('turned180') : ''}`;
  }
  const [number, turned] = slots[0];
  return `${TFS.t('filePage', { n: index + 1, number })}${turned ? TFS.t('turnedNote') : ''}`;
}

function showOutput(pages, layout) {
  const box = $('#output-preview');
  box.classList.toggle('exam-grid--sheets', MODES[settings.mode].sheets);
  render(
    box,
    pages.map((canvas, i) => {
      const caption = fileCaption(layout[i], i);
      return figure(thumb(canvas, caption), caption);
    }),
  );
}

function setBusy(text) {
  $('#status').hidden = !text;
  $('#status-text').textContent = text || '';
  $('#download').disabled = Boolean(text);
}

/** Arabic names the number of pages in its own way; other languages just use the digits. */
function countedPages(pages) {
  if (TFS.lang !== 'ar') return String(pages);
  if (pages === 1) return 'صفحة واحدة';
  if (pages === 2) return 'صفحتين';
  return pages <= 10 ? `${pages} صفحات` : `${pages} صفحة`;
}

function explain(code, pages) {
  if (code === 'pages') return TFS.t('errPages', { n: countedPages(pages) });
  if (code === 'password') return TFS.t('errPassword');
  if (code === 'unreadable') return TFS.t('errUnreadable');
  return TFS.t('errGeneric');
}

function fail(error) {
  console.error(error);
  setBusy('');
  alertDialog({ title: TFS.t('failTitle'), message: explain(error.message) });
}

/** Redraw every preview from freshly built PDFs. */
async function refresh() {
  if (!source) return;
  const request = (version += 1);
  const { buffer } = source;
  setBusy(TFS.t('updating'));
  try {
    const [logical, output] = await Promise.all([
      buildOptions('logical').then((options) => buildExam(buffer, options)),
      buildOptions(settings.mode).then((options) => buildExam(buffer, options)),
    ]);
    if (request !== version) return;
    const pages = await renderPages(logical.pdf, 420);
    const sides = await renderPages(output.pdf, 420);
    if (request !== version) return;
    showPages(pages);
    showOutput(sides, output.layout);
    $('#editor').hidden = false;
    setBusy('');
  } catch (error) {
    if (request === version) fail(error);
  }
}

const refreshSoon = debounce(refresh, 250);

/* ------------------------------------------------------------------- guide -- */

function showGuide() {
  hideHover();
  const { mode, program } = settings;
  const rows = printSettings(program, mode);
  render(
    $('#guide-settings'),
    rows.map(({ term, gloss, value, note }) =>
      h(
        'div',
        { class: 'exam-setting' },
        h('span', { class: 'exam-setting__what' }, h('bdi', { dir: 'ltr' }, term), gloss ? h('small', {}, gloss) : null),
        h('strong', { class: 'exam-setting__value' }, h('bdi', {}, value)),
        note ? h('span', { class: 'exam-setting__note' }, note) : null,
      ),
    ),
  );
  render(
    $('#guide-shots'),
    printShots(program, mode).map(({ src, caption }) =>
      h(
        'figure',
        { class: 'exam-shot' },
        h('a', { href: src, target: '_blank', rel: 'noopener' }, h('img', { src, alt: caption, loading: 'lazy' })),
        h(
          'figcaption',
          {},
          caption,
          TFS.t('shotHint'),
          direction === 'ltr' ? TFS.t('shotRtl') : null,
        ),
      ),
    ),
  );
  $('#guide-title').textContent = `${modeName(mode)} — ${PROGRAMS[program]}`;
}

/* ---------------------------------------------------------------- controls -- */

function save() {
  storage.set(STORE, settings);
}

function summary() {
  const sheets = MODES[settings.mode].sheets;
  const filePages = copies * (sheets ? 2 : 4);
  $('#summary').textContent = TFS.t('summary', { copies, pages: filePages });
}

function showControls() {
  $('#number-options').hidden = settings.digits === 'none';
  $('#blank-option').hidden = !source || source.pages === 4;
  $('#custom-frame-field').hidden = settings.frame !== 'custom';
  $('#custom-frame-value').textContent = `${settings.customFrame}%`;
  const scale = frameScale();
  $('#frame-hint').textContent = scale
    ? TFS.t('frameHint', { scale, mm: ((100 - scale) * MM_PER_SCALE_STEP).toFixed(2) })
    : TFS.t('frameNone');
  $('#frame-warning').hidden = !scale;
  summary();
}

function bindRadios(name, key, onChange) {
  for (const input of $$(`input[name="${name}"]`)) {
    input.checked = input.value === String(settings[key]);
    input.addEventListener('change', () => {
      settings[key] = input.value;
      save();
      showControls();
      onChange();
    });
  }
}

bindRadios('digits', 'digits', refresh);
bindRadios('position', 'position', refresh);
bindRadios('size', 'size', refresh);
bindRadios('frame', 'frame', refresh);
bindRadios('mode', 'mode', () => (showGuide(), refresh()));
bindRadios('program', 'program', showGuide);

/** Previews, the booklet and the folding check all follow the exam's reading direction. */
function showDirection() {
  const english = direction === 'ltr';
  for (const id of ['#pages-preview', '#output-preview', '#booklet-preview']) $(id).dir = direction;
  $('#check-cover').textContent = TFS.t(english ? 'checkCoverLeft' : 'checkCoverRight');
  $('#check-inside').textContent = TFS.t(english ? 'checkInsideLtr' : 'checkInsideRtl');
}

for (const input of $$('input[name="direction"]')) {
  input.checked = input.value === direction;
  input.addEventListener('change', () => {
    direction = input.value;
    showDirection();
    showGuide();
    refresh();
  });
}

const startInput = $('#start-number');
bindLatinDigits(startInput, { mode: 'integer' });
startInput.value = settings.start;
startInput.addEventListener('input', () => {
  const value = parseNumber(startInput.value);
  if (!Number.isInteger(value) || value < 0 || value > 9999) return;
  settings.start = value;
  save();
  refreshSoon();
});
startInput.addEventListener('blur', () => (startInput.value = settings.start));

const blankInput = $('#number-blank');
blankInput.checked = settings.numberBlank;
blankInput.addEventListener('change', () => {
  settings.numberBlank = blankInput.checked;
  save();
  refresh();
});

const frameRange = $('#custom-frame');
frameRange.value = settings.customFrame;
frameRange.addEventListener('input', () => {
  settings.customFrame = Number(frameRange.value);
  save();
  showControls();
  refreshSoon();
});

const copiesInput = $('#copies');
bindLatinDigits(copiesInput, { mode: 'integer' });

function setCopies(value, { write = true } = {}) {
  copies = Math.min(MAX_COPIES, Math.max(1, Math.trunc(value) || 1));
  if (write) copiesInput.value = copies;
  summary();
}

copiesInput.addEventListener('input', () => setCopies(parseNumber(copiesInput.value), { write: false }));
copiesInput.addEventListener('blur', () => setCopies(copies));
$('#copies-less').addEventListener('click', () => setCopies(copies - 1));
$('#copies-more').addEventListener('click', () => setCopies(copies + 1));

$('#download').addEventListener('click', async () => {
  if (!source) return;
  const { buffer, name } = source;
  const mode = settings.mode;
  const count = copies;
  setBusy(TFS.t('building'));
  try {
    const { pdf } = await buildExam(buffer, await buildOptions(mode, count));
    downloadBlob(new Blob([pdf], { type: 'application/pdf' }), `${name} - ${modeName(mode)}${direction === 'ltr' ? ` - ${TFS.t('fileEnglish')}` : ''} - ${TFS.t('fileCopies', { n: count })}.pdf`);
    setBusy('');
    toast(TFS.t('downloaded'));
  } catch (error) {
    fail(error);
  }
});

/* -------------------------------------------------------------------- file -- */

async function open(file) {
  if (!file) return;
  if (!(await isPdf(file))) {
    alertDialog({ message: TFS.t('notPdf') });
    return;
  }
  const request = (version += 1);
  source = null;
  $('#editor').hidden = true;
  shownName = file.name;
  $('#file-name').textContent = file.name;
  setBusy(TFS.t('reading'));
  try {
    const buffer = await file.arrayBuffer();
    const info = await inspectExam(buffer);
    if (request !== version) return;
    if (info.error) {
      setBusy('');
      shownName = '';
      $('#file-name').textContent = TFS.t('dropTitle');
      alertDialog({ title: TFS.t('unsuitable'), message: explain(info.error, info.pages) });
      return;
    }
    // Invisible and broken characters would end up in the downloaded file's name.
    const name = file.name.replace(/\.pdf$/i, '').replace(/[\p{C}�]/gu, '').trim() || TFS.t('defaultName');
    source = { name, buffer, pages: info.pages };
    $('#file-info').textContent = TFS.t(info.pages === 3 ? 'added3' : 'added4');
    $('#size-warning').hidden = !info.resized;
    setCopies(1);
    showControls();
    refresh();
  } catch (error) {
    if (request === version) fail(error);
  }
}

const dropzone = $('#dropzone');
dropzone.addEventListener('click', async () => open(await pickFile('.pdf,application/pdf')));
dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    dropzone.click();
  }
});
for (const type of ['dragenter', 'dragover']) dropzone.addEventListener(type, (e) => (e.preventDefault(), dropzone.classList.add('dropzone--over')));
for (const type of ['dragleave', 'drop']) dropzone.addEventListener(type, (e) => (e.preventDefault(), dropzone.classList.remove('dropzone--over')));
dropzone.addEventListener('drop', (event) => open(event.dataTransfer.files?.[0]));

TFS.onLang(() => {
  if (shownName) $('#file-name').textContent = shownName;
  if (source) $('#file-info').textContent = TFS.t(source.pages === 3 ? 'added3' : 'added4');
  showControls();
  showDirection();
  showGuide();
  if (source) refresh();
});
// Python starts downloading now, so it is likely ready once a file is chosen.
warmExamEngine();
