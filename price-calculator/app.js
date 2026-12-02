/**
 * Print price calculator. Pages of PDF, Word, PowerPoint and image files are counted in the browser,
 * then each file is priced from its options. Nothing is uploaded.
 *
 * Pricing, per file and per copy:
 *   paper = pages / pagesPerRiyal            (pages halve when two pages share a sheet)
 *   wire  = 5, or pages/10 above 50 pages (one side) / pages/20 above 100 pages (two sides)
 *   glue  = 5
 *   total = (paper + wire + glue) x copies
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const WIRE_FLAT = 5;
  const GLUE_FLAT = 5;
  const DEFAULTS = { rate: 10, sides: 1, copies: 1, double: false, wire: false, glue: false };

  let defaults = { ...DEFAULTS };
  let items = [];
  let nextId = 1;
  let recordId = null;
  let recordCreated = null;

  /* --------------------------------------------------------------- history -- */

  const HISTORY_KEY = 'tfs.priceHistory';
  const FIELDS = ['name', 'pages', 'rate', 'sides', 'copies', 'double', 'wire', 'glue'];

  function loadHistory() {
    try {
      const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 200)));
    } catch {
      /* storage is full or blocked: the work stays on screen */
    }
  }

  const grandTotal = () => items.reduce((sum, item) => sum + price(item).total, 0);

  /** Saves the current work as a record (new on the first change, the same record afterwards). */
  function persist() {
    if (!items.length) return;
    const now = new Date().toISOString();
    if (recordId === null) {
      recordId = Date.now();
      recordCreated = now;
    }
    const record = {
      id: recordId,
      name: $('record-name').value.trim(),
      createdAt: recordCreated,
      savedAt: now,
      total: grandTotal(),
      items: items.map((item) => Object.fromEntries(FIELDS.map((key) => [key, item[key]]))),
    };
    const list = loadHistory().filter((r) => r.id !== recordId);
    list.unshift(record);
    saveHistory(list);
    renderHistory();
  }

  function formatDate(iso) {
    return new Intl.DateTimeFormat(`${TFS.lang}-u-ca-gregory-nu-latn`, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
  }

  function renderHistory() {
    const box = $('history');
    box.replaceChildren();
    const list = loadHistory();
    $('clear-history').hidden = !list.length;
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = TFS.t('historyEmpty');
      box.append(empty);
      return;
    }
    for (const record of list) {
      const row = document.createElement('div');
      row.className = 'calc-rec' + (record.id === recordId ? ' calc-rec--open' : '');
      const top = document.createElement('div');
      top.className = 'calc-rec__top';
      const name = document.createElement('span');
      name.className = 'calc-rec__name';
      name.textContent = record.name || TFS.t('untitled');
      const sum = document.createElement('span');
      sum.className = 'calc-rec__sum';
      sum.textContent = money(record.total || 0);
      top.append(name, sum);
      const meta = document.createElement('div');
      meta.className = 'calc-rec__meta';
      meta.textContent = [TFS.t('filesCount', { n: record.items.length }), TFS.t('savedAt', { date: formatDate(record.savedAt) })].join(' · ');
      meta.title = formatDate(record.createdAt);
      const actions = document.createElement('div');
      actions.className = 'calc-rec__actions';
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'btn btn--sm btn--tonal';
      edit.textContent = record.id === recordId ? TFS.t('openNow') : TFS.t('edit');
      edit.disabled = record.id === recordId;
      edit.addEventListener('click', () => openRecord(record));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn--sm btn--ghost';
      del.textContent = TFS.t('deleteRecord');
      del.addEventListener('click', () => {
        if (!confirm(TFS.t('confirmDeleteRecord'))) return;
        saveHistory(loadHistory().filter((r) => r.id !== record.id));
        if (record.id === recordId) recordId = null;
        renderHistory();
      });
      actions.append(edit, del);
      row.append(top, meta, actions);
      box.append(row);
    }
  }

  function openRecord(record) {
    recordId = record.id;
    recordCreated = record.createdAt;
    $('record-name').value = record.name || '';
    items = record.items.map((item) => ({ ...DEFAULTS, ...item, id: nextId++ }));
    renderAll();
    renderHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Digits typed in Arabic, Urdu, Hindi or Bengali become plain digits. */
  function plainDigits(text) {
    return String(text)
      .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
      .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0)
      .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x0966)
      .replace(/[০-৯]/g, (d) => d.charCodeAt(0) - 0x09e6)
      .replace(/٫/g, '.');
  }

  /** A number, or a simple sum such as 12+8. Anything else gives null. */
  function evaluate(text) {
    const clean = plainDigits(text).trim();
    if (!clean) return null;
    if (!/^[0-9+\-*/().\s]+$/.test(clean)) return null;
    try {
      const value = Function(`"use strict";return (${clean})`)();
      return Number.isFinite(value) ? value : null;
    } catch {
      return null;
    }
  }

  const money = (n) => `${n.toFixed(2)} ${TFS.t('unit')}`;

  function price(item) {
    let pages = Math.max(0, Math.round(item.pages) || 0);
    if (item.double) pages /= 2;
    const rate = item.rate > 0 ? item.rate : 1;
    const copies = item.copies >= 1 ? Math.round(item.copies) : 1;
    let wire = 0;
    if (item.wire) wire = item.sides === 2 ? (pages <= 100 ? WIRE_FLAT : pages / 20) : pages <= 50 ? WIRE_FLAT : pages / 10;
    const glue = item.glue ? GLUE_FLAT : 0;
    const paper = pages / rate;
    return { paper, wire, glue, total: (paper + wire + glue) * copies };
  }

  /* ----------------------------------------------------------------- forms -- */

  function numberField(label, value, onInput) {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const span = document.createElement('span');
    span.className = 'field__label';
    span.textContent = label;
    const input = document.createElement('input');
    input.className = 'input';
    input.type = 'text';
    input.inputMode = 'decimal';
    input.value = value;
    input.addEventListener('input', () => {
      input.value = plainDigits(input.value);
      onInput(evaluate(input.value));
    });
    input.addEventListener('change', () => {
      const result = evaluate(input.value);
      if (result === null) {
        input.setAttribute('aria-invalid', 'true');
        input.title = TFS.t('invalid');
        alert(TFS.t('invalid'));
        input.value = '0';
        onInput(0);
      } else {
        input.removeAttribute('aria-invalid');
        input.value = String(result);
      }
    });
    wrap.append(span, input);
    return wrap;
  }

  function sidesField(value, onChange) {
    const wrap = document.createElement('label');
    wrap.className = 'field';
    const span = document.createElement('span');
    span.className = 'field__label';
    span.textContent = TFS.t('sides');
    const select = document.createElement('select');
    select.className = 'select';
    for (const [v, key] of [[1, 'oneSide'], [2, 'twoSides']]) {
      const option = new Option(TFS.t(key), String(v));
      option.selected = v === value;
      select.append(option);
    }
    select.addEventListener('change', () => onChange(Number(select.value)));
    wrap.append(span, select);
    return wrap;
  }

  function checkField(label, checked, onChange) {
    const wrap = document.createElement('label');
    wrap.className = 'check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    const span = document.createElement('span');
    span.textContent = label;
    wrap.append(input, span);
    return wrap;
  }

  function optionFields(model, onChange) {
    const grid = document.createElement('div');
    grid.className = 'calc-grid';
    const set = (key) => (value) => {
      model[key] = value;
      onChange();
    };
    const numeric = (key) => (value) => {
      if (value !== null) {
        model[key] = value;
        onChange();
      }
    };
    grid.append(
      numberField(TFS.t('rate'), model.rate, numeric('rate')),
      numberField(TFS.t('copies'), model.copies, numeric('copies')),
      sidesField(model.sides, set('sides')),
    );
    const checks = document.createElement('div');
    checks.className = 'calc-checks';
    checks.append(
      checkField(TFS.t('double'), model.double, set('double')),
      checkField(TFS.t('wire'), model.wire, set('wire')),
      checkField(TFS.t('glue'), model.glue, set('glue')),
    );
    return [grid, checks];
  }

  function stat(label) {
    const box = document.createElement('div');
    box.className = 'stat';
    const value = document.createElement('span');
    value.className = 'stat__value';
    const caption = document.createElement('span');
    caption.className = 'stat__label';
    caption.textContent = label;
    box.append(value, caption);
    return { box, value };
  }

  /* ----------------------------------------------------------------- files -- */

  function renderItem(item) {
    const card = document.createElement('article');
    card.className = 'card calc-file fade-in';

    const head = document.createElement('div');
    head.className = 'calc-file__head';
    const name = document.createElement('div');
    name.className = 'calc-file__name';
    const title = document.createElement('b');
    title.textContent = TFS.t('file', { n: items.indexOf(item) + 1 });
    const sub = document.createElement('small');
    sub.textContent = item.name || TFS.t('manual');
    name.append(title, sub);
    const remove = document.createElement('button');
    remove.className = 'btn btn--ghost btn--sm';
    remove.type = 'button';
    remove.setAttribute('aria-label', TFS.t('remove'));
    remove.innerHTML = '<svg class="icon icon--sm"><use href="../assets/img/icons.svg#trash"/></svg>';
    remove.addEventListener('click', () => {
      items = items.filter((i) => i !== item);
      renderAll();
      persist();
    });
    head.append(name, remove);

    const pages = numberField(TFS.t('pages'), item.pages, (value) => {
      if (value !== null) {
        item.pages = value;
        changed();
      }
    });

    const paper = stat(TFS.t('paper'));
    const wire = stat(TFS.t('wirePrice'));
    const glue = stat(TFS.t('gluePrice'));
    const total = stat(TFS.t('total'));
    total.box.classList.add('stat--accent');
    const results = document.createElement('div');
    results.className = 'calc-results';
    results.append(paper.box, wire.box, glue.box, total.box);

    function update() {
      const p = price(item);
      paper.value.textContent = money(p.paper);
      wire.value.textContent = money(p.wire);
      glue.value.textContent = money(p.glue);
      total.value.textContent = money(p.total);
      updateGrand();
    }
    const changed = () => {
      update();
      persist();
    };

    card.append(head, pages, ...optionFields(item, changed), results);
    update();
    return card;
  }

  function updateGrand() {
    $('grand').textContent = money(grandTotal());
  }

  function renderAll() {
    const list = $('files');
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = TFS.t('empty');
      list.append(empty);
    }
    for (const item of items) list.append(renderItem(item));
    updateGrand();
  }

  function renderDefaults() {
    const box = $('defaults');
    box.replaceChildren(...optionFields(defaults, () => {}));
  }

  function addItem(pages, name) {
    items.push({ id: nextId++, name, pages, ...defaults });
    renderAll();
    persist();
  }

  /* ------------------------------------------------------------ file input -- */

  const read = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });

  async function countPages(file) {
    const name = (file.name || '').toLowerCase();
    if (file.type === 'application/pdf' || name.endsWith('.pdf')) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.worker.min.js';
      const pdf = await window.pdfjsLib.getDocument(new Uint8Array(await read(file))).promise;
      return pdf.numPages;
    }
    if (name.endsWith('.docx')) {
      const zip = await window.JSZip.loadAsync(await read(file));
      const xml = await zip.file('docProps/app.xml')?.async('text');
      const pages = xml && new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagName('Pages')[0];
      return pages ? parseInt(pages.textContent, 10) || 1 : 1;
    }
    if (name.endsWith('.pptx')) {
      const zip = await window.JSZip.loadAsync(await read(file));
      return Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
    }
    if (/\.(png|jpe?g)$/.test(name) || /^image\/(png|jpeg)$/.test(file.type)) return 1;
    return null;
  }

  async function addFiles(list) {
    // Copy first: the browser empties the live FileList once the event handler returns.
    for (const file of Array.from(list)) {
      try {
        const pages = await countPages(file);
        if (pages !== null) addItem(pages, file.name);
      } catch {
        alert(TFS.t('unreadable', { name: file.name }));
      }
    }
  }

  const dropzone = $('dropzone');
  const input = $('file-input');
  input.addEventListener('change', () => {
    addFiles(input.files);
    input.value = '';
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dropzone--over');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dropzone--over'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dropzone--over');
    addFiles(e.dataTransfer.files);
  });
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      input.click();
    }
  });

  $('add-manual').addEventListener('click', () => addItem(0, ''));
  $('reset').addEventListener('click', () => {
    if (items.length && !confirm(TFS.t('confirmReset'))) return;
    // the work so far stays in the history; this starts a fresh one
    items = [];
    recordId = null;
    $('record-name').value = '';
    renderAll();
    renderHistory();
  });
  $('apply-all').addEventListener('click', () => {
    for (const item of items) Object.assign(item, defaults);
    renderAll();
    persist();
  });

  $('record-name').addEventListener('input', persist);
  $('clear-history').addEventListener('click', () => {
    if (!confirm(TFS.t('confirmClearHistory'))) return;
    saveHistory([]);
    recordId = null;
    renderHistory();
  });

  TFS.onLang(() => {
    renderDefaults();
    renderAll();
    renderHistory();
  });

  /* The corner arrow: shown while the total card is off screen, scrolls to it. */
  const totalCard = $('total-card');
  const toTotal = $('to-total');
  toTotal.addEventListener('click', () => totalCard.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  new IntersectionObserver(([entry]) => { toTotal.hidden = entry.isIntersecting; }).observe(totalCard);
})();
