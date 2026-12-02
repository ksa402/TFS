/**
 * Reads a workbook (.xlsx or .csv) into a plain "sheet model" that the renderer can draw:
 * column widths, row heights, merged ranges and, per cell, the text as Excel would show it plus its style.
 */

const THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47'];
const BORDER_WIDTH = { hair: 0.5, thin: 1, dotted: 1, dashed: 1, mediumDashed: 2, dashDot: 1, mediumDashDot: 2, dashDotDot: 1, medium: 2, double: 3, thick: 3 };
const BORDER_DASH = { dotted: [1, 2], dashed: [4, 2], mediumDashed: [4, 2], dashDot: [4, 2, 1, 2], mediumDashDot: [4, 2, 1, 2], dashDotDot: [4, 2, 1, 2, 1, 2] };

function applyTint(hex, tint) {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mixed = channels.map((v) => Math.round(tint > 0 ? v * (1 - tint) + 255 * tint : v * (1 + tint)));
  return '#' + mixed.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function colorOf(color) {
  if (!color) return null;
  if (color.argb) return '#' + color.argb.slice(-6);
  if (color.theme !== undefined) return applyTint(THEME[color.theme] || '000000', color.tint || 0);
  return null;
}

/* ------------------------------------------------------------ number formats -- */

const generalNumber = (v) => String(Number(v.toPrecision(11)));

function monthDayNames(kind, style, index) {
  const locale = `${window.TFS?.lang || 'en'}-u-ca-gregory-nu-latn`;
  const date = new Date(Date.UTC(2021, kind === 'month' ? index : 0, kind === 'month' ? 1 : 3 + index));
  return new Intl.DateTimeFormat(locale, { [kind === 'month' ? 'month' : 'weekday']: style, timeZone: 'UTC' }).format(date);
}

function formatDate(date, format) {
  const tokens = format.match(/"[^"]*"|\\.|\[[^\]]*\]|yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|am\/pm|A\/P|./gi) || [];
  const twelve = tokens.some((t) => /^(am\/pm|a\/p)$/i.test(t));
  const isTime = (t) => /^(h|hh|s|ss)$/i.test(t);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  return tokens
    .map((token, i) => {
      const t = token.toLowerCase();
      if (token[0] === '"') return token.slice(1, -1);
      if (token[0] === '\\') return token.slice(1);
      if (token[0] === '[') return '';
      if (t === 'yyyy') return pad(date.getUTCFullYear(), 4);
      if (t === 'yy') return pad(date.getUTCFullYear() % 100);
      if (t === 'm' || t === 'mm') {
        const before = tokens.slice(0, i).reverse().find((x) => x !== ':' && x !== ' ');
        const after = tokens.slice(i + 1).find((x) => x !== ':' && x !== ' ');
        if ((before && /^(h|hh)$/i.test(before)) || (after && /^(s|ss)$/i.test(after) && tokens[i + 1] === ':')) {
          return t === 'mm' ? pad(date.getUTCMinutes()) : String(date.getUTCMinutes());
        }
        return t === 'mm' ? pad(date.getUTCMonth() + 1) : String(date.getUTCMonth() + 1);
      }
      if (t === 'mmm') return monthDayNames('month', 'short', date.getUTCMonth());
      if (t === 'mmmm') return monthDayNames('month', 'long', date.getUTCMonth());
      if (t === 'mmmmm') return monthDayNames('month', 'narrow', date.getUTCMonth());
      if (t === 'd') return String(date.getUTCDate());
      if (t === 'dd') return pad(date.getUTCDate());
      if (t === 'ddd') return monthDayNames('weekday', 'short', date.getUTCDay());
      if (t === 'dddd') return monthDayNames('weekday', 'long', date.getUTCDay());
      if (t === 'h' || t === 'hh') {
        const h = twelve ? date.getUTCHours() % 12 || 12 : date.getUTCHours();
        return t === 'hh' ? pad(h) : String(h);
      }
      if (t === 's') return String(date.getUTCSeconds());
      if (t === 'ss') return pad(date.getUTCSeconds());
      if (t === 'am/pm') return date.getUTCHours() < 12 ? 'AM' : 'PM';
      if (t === 'a/p') return date.getUTCHours() < 12 ? 'A' : 'P';
      return isTime(t) ? '' : token;
    })
    .join('');
}

function serialToDate(serial) {
  return new Date(Math.round((serial - 25569) * 86400000));
}

function isDateFormat(section) {
  const bare = section.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '');
  return /[ymdhs]/i.test(bare) && !/[#0]/.test(bare.replace(/0+\.?0*/g, '')) ? /[ymd]|h|s/i.test(bare) && !/^[\s#0?.,%$€£E+\-()]*$/.test(bare) : false;
}

function formatNumberPattern(value, section, negativeWithoutSection) {
  let text = '';
  let core = '';
  let prefix = '';
  let suffix = '';
  let started = false;
  let ended = false;
  let percent = 0;
  for (let i = 0; i < section.length; i++) {
    const ch = section[i];
    if (ch === '"') {
      const end = section.indexOf('"', i + 1);
      const lit = section.slice(i + 1, end < 0 ? undefined : end);
      i = end < 0 ? section.length : end;
      if (started) ended = true;
      (ended || started ? (suffix += lit) : (prefix += lit));
    } else if (ch === '\\') {
      i++;
      if (started) ended = true;
      (started ? (suffix += section[i] || '') : (prefix += section[i] || ''));
    } else if (ch === '_') {
      i++;
      (started ? (suffix += ' ') : (prefix += ' '));
    } else if (ch === '*') {
      i++;
    } else if (/[#0?.,]/.test(ch) && !ended) {
      started = true;
      core += ch;
    } else if (ch === '%') {
      percent++;
      (started ? (suffix += '%') : (prefix += '%'));
      if (started) ended = true;
    } else if (/e/i.test(ch) && /^e[+-]/i.test(section.slice(i)) && started) {
      core += 'E';
      ended = true;
      i += 1;
      while (section[i + 1] === '0') i++;
    } else {
      if (started) ended = true;
      (started ? (suffix += ch) : (prefix += ch));
    }
  }
  let number = Math.abs(value) * 100 ** percent;
  const [intPattern, decPattern = ''] = core.replace(/E$/, '').split('.');
  const requiredDecimals = (decPattern.match(/0/g) || []).length;
  const decimals = decPattern.replace(/,/g, '').length;
  let digits;
  if (core.endsWith('E')) digits = number.toExponential(decimals).replace('e+', 'E+').replace('e-', 'E-');
  else digits = number.toFixed(decimals);
  let [intPart, decPart = ''] = digits.split('.');
  while (decPart.length > requiredDecimals && decPart.endsWith('0')) decPart = decPart.slice(0, -1);
  const minInt = (intPattern.match(/0/g) || []).length;
  if (!core.endsWith('E')) {
    if (intPart === '0' && minInt === 0 && decimals > 0) intPart = '';
    intPart = intPart.padStart(minInt, '0');
    if (intPattern.includes(',')) intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  text = intPart + (decPart ? '.' + decPart : '');
  return (negativeWithoutSection && value < 0 ? '-' : '') + prefix + text + suffix;
}

function formatValue(value, format) {
  const code = format && format !== 'General' ? format : '';
  if (value instanceof Date) return formatDate(value, code || 'yyyy-mm-dd');
  if (!code || code === '@') return generalNumber(value);
  const sections = code.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  let section = sections[0];
  let number = value;
  let implicitMinus = true;
  if (sections.length > 1 && value < 0) {
    section = sections[1];
    number = -value;
    implicitMinus = false;
  } else if (sections.length > 2 && value === 0) {
    section = sections[2];
  }
  section = section
    .replace(/\[\$([^\]-]*)(?:-[^\]]*)?\]/g, (_, symbol) => (symbol ? `"${symbol}"` : ''))
    .replace(/\[[^\]]*\]/g, '');
  if (isDateFormat(section)) return formatDate(serialToDate(value), section);
  return formatNumberPattern(number, section, implicitMinus);
}

function displayText(cell) {
  let value = cell.value;
  if (value && typeof value === 'object' && !(value instanceof Date) && 'result' in value) value = value.result;
  if (value === null || value === undefined) return { text: '', num: false };
  if (value instanceof Date) return { text: formatValue(value, cell.numFmt), num: true };
  if (typeof value === 'number') return { text: formatValue(value, cell.numFmt), num: true };
  if (typeof value === 'boolean') return { text: value ? 'TRUE' : 'FALSE', num: false };
  if (typeof value === 'object') {
    if (value.richText) return { text: value.richText.map((r) => r.text).join(''), num: false };
    if (value.text !== undefined) return { text: String(value.text?.richText ? value.text.richText.map((r) => r.text).join('') : value.text), num: false };
    if (value.error) return { text: value.error, num: false };
    return { text: '', num: false };
  }
  return { text: String(value), num: false };
}

/* --------------------------------------------------------------- styles -- */

function styleOf(cell) {
  const font = cell.font || {};
  const fill = cell.fill;
  const align = cell.alignment || {};
  const border = cell.border || {};
  const edge = (side) => {
    const b = border[side];
    if (!b || !b.style) return null;
    return { w: BORDER_WIDTH[b.style] || 1, dash: BORDER_DASH[b.style] || null, dbl: b.style === 'double', color: colorOf(b.color) || '#000000' };
  };
  return {
    f: {
      name: font.name || 'Calibri',
      sz: font.size || 11,
      b: !!font.bold,
      i: !!font.italic,
      u: !!font.underline,
      s: !!font.strike,
      color: colorOf(font.color) || '#000000',
    },
    fill: fill && fill.type === 'pattern' && fill.pattern !== 'none' ? colorOf(fill.pattern === 'solid' ? fill.fgColor : fill.fgColor) : null,
    h: align.horizontal || 'general',
    v: align.vertical || 'bottom',
    wrap: !!align.wrapText,
    shrink: !!align.shrinkToFit,
    rot: align.textRotation === 'vertical' ? 255 : Number(align.textRotation) || 0,
    indent: align.indent || 0,
    bd: { t: edge('top'), r: edge('right'), b: edge('bottom'), l: edge('left') },
  };
}

const hasBorder = (s) => s.bd.t || s.bd.r || s.bd.b || s.bd.l;

/* ---------------------------------------------------------------- xlsx -- */

function parseRange(ref) {
  const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(ref);
  if (!m) return null;
  const col = (s) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  return { c1: col(m[1]) - 1, r1: +m[2] - 1, c2: col(m[3]) - 1, r2: +m[4] - 1 };
}

function fromWorksheet(ws) {
  const rtl = !!(ws.views && ws.views[0] && ws.views[0].rightToLeft);
  const rowsData = [];
  const rowHeights = [];
  const hiddenRows = new Set();
  let maxR = -1;
  let maxC = -1;

  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    const r = rowNumber - 1;
    if (row.hidden) hiddenRows.add(r);
    if (row.height) rowHeights[r] = (row.height * 4) / 3;
    const cells = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const c = colNumber - 1;
      const isSlave = cell.master && cell.master !== cell;
      const { text, num } = isSlave ? { text: '', num: false } : displayText(cell);
      const style = styleOf(cell);
      if (!text && !style.fill && !hasBorder(style)) return;
      cells[c] = { t: text, num, ...style };
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    });
    rowsData[r] = cells;
  });

  const merges = (ws.model.merges || []).map(parseRange).filter(Boolean);
  for (const m of merges) {
    maxR = Math.max(maxR, m.r2);
    maxC = Math.max(maxC, m.c2);
  }
  if (maxR < 0 || maxC < 0) return null;

  const defaultColWidth = ws.properties?.defaultColWidth || 8.43;
  const colW = [];
  for (let c = 0; c <= maxC; c++) {
    const col = ws.getColumn(c + 1);
    colW[c] = col.hidden ? 0 : Math.round((col.width || defaultColWidth) * 7 + 5);
  }
  const rows = [];
  const rowH = [];
  for (let r = 0; r <= maxR; r++) {
    rows[r] = rowsData[r] || [];
    rowH[r] = hiddenRows.has(r) ? 0 : rowHeights[r] || null;
  }
  const sheet = { name: ws.name, rtl, nR: maxR + 1, nC: maxC + 1, colW, rowH, rows, merges, defaultRowH: ((ws.properties?.defaultRowHeight || 15) * 4) / 3, defaultColW: Math.round(defaultColWidth * 7 + 5), images: [], titles: null, breaks: new Set(), offR: 0, offC: 0 };

  // print area: only that part of the sheet is printed, as in Excel
  const setup = ws.pageSetup || {};
  const areaText = String(setup.printArea || '').replace(/^[^!]*!/, '');
  const area = areaText && !areaText.includes(',') ? parseRange(areaText.replace(/\$/g, '')) : null;
  if (area) cropSheet(sheet, area);

  // rows repeated at the top of every page (print titles) and manual page breaks
  const titles = /^\$?(\d+):\$?(\d+)$/.exec(String(setup.printTitlesRow || ''));
  if (titles) {
    const from = +titles[1] - 1 - sheet.offR;
    const to = +titles[2] - 1 - sheet.offR;
    if (from >= 0 && to < sheet.nR) sheet.titles = { from, to };
  }
  for (const brk of ws.rowBreaks || []) {
    const at = brk.id - sheet.offR;
    if (at > 0 && at < sheet.nR) sheet.breaks.add(at);
  }
  return sheet;
}

/** Keeps only the print area of a sheet; positions are shifted so the area starts at 0,0. */
function cropSheet(sheet, a) {
  const rows = [];
  for (let r = a.r1; r <= a.r2; r++) {
    const src = sheet.rows[r] || [];
    const row = [];
    for (let c = a.c1; c <= a.c2; c++) if (src[c]) row[c - a.c1] = src[c];
    rows.push(row);
  }
  sheet.colW = Array.from({ length: a.c2 - a.c1 + 1 }, (_, i) => sheet.colW[a.c1 + i] ?? sheet.defaultColW);
  sheet.rowH = Array.from({ length: a.r2 - a.r1 + 1 }, (_, i) => sheet.rowH[a.r1 + i] ?? null);
  sheet.merges = sheet.merges
    .filter((m) => m.r1 >= a.r1 && m.r2 <= a.r2 && m.c1 >= a.c1 && m.c2 <= a.c2)
    .map((m) => ({ r1: m.r1 - a.r1, r2: m.r2 - a.r1, c1: m.c1 - a.c1, c2: m.c2 - a.c1 }));
  sheet.rows = rows;
  sheet.nR = rows.length;
  sheet.nC = sheet.colW.length;
  sheet.offR = a.r1;
  sheet.offC = a.c1;
}

/** Pictures placed on the sheet. They are decoded here so drawing stays synchronous. */
async function attachImages(sheet, ws, workbook) {
  const EMU = 9525;
  for (const item of ws.getImages ? ws.getImages() : []) {
    try {
      const media = workbook.getImage(item.imageId);
      if (!media || !media.buffer) continue;
      const bitmap = await createImageBitmap(new Blob([media.buffer], { type: `image/${media.extension === 'jpg' ? 'jpeg' : media.extension}` }));
      const { tl, br, ext } = item.range;
      const at = (p) => ({ col: (p.nativeCol ?? Math.floor(p.col)) - sheet.offC, row: (p.nativeRow ?? Math.floor(p.row)) - sheet.offR, dx: (p.nativeColOff || 0) / EMU, dy: (p.nativeRowOff || 0) / EMU });
      sheet.images.push({ bitmap, tl: at(tl), br: br ? at(br) : null, w: ext ? ext.width : bitmap.width, h: ext ? ext.height : bitmap.height });
    } catch {
      // an unreadable picture is skipped
    }
  }
}

/* ----------------------------------------------------------------- csv -- */

function parseCsv(text) {
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delimiter = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function fromCsv(text, name) {
  const data = parseCsv(text.replace(/^﻿/, ''));
  const nR = data.length;
  const nC = Math.max(0, ...data.map((r) => r.length));
  if (!nR || !nC) return null;
  const base = { f: { name: 'Calibri', sz: 11, b: false, i: false, u: false, s: false, color: '#000000' }, fill: null, h: 'general', v: 'bottom', wrap: false, indent: 0, bd: { t: null, r: null, b: null, l: null } };
  const colW = Array.from({ length: nC }, (_, c) => {
    const longest = Math.max(...data.map((r) => (r[c] || '').length), 4);
    return Math.min(60, Math.max(8, longest)) * 7 + 10;
  });
  const rows = data.map((r) => r.map((t) => ({ t, num: /^-?[\d.,]+%?$/.test(t.trim()) && t.trim() !== '', ...base })));
  return { name, rtl: false, nR, nC, colW, rowH: Array(nR).fill(null), rows, merges: [], defaultRowH: 20, defaultColW: 70, images: [], titles: null, breaks: new Set(), offR: 0, offC: 0 };
}

/* -------------------------------------------------------------- public -- */

export async function readWorkbook(file) {
  const lower = file.name.toLowerCase();
  const baseName = file.name.replace(/\.[^.]+$/, '');
  if (lower.endsWith('.csv')) {
    const sheet = fromCsv(await file.text(), baseName);
    return { name: baseName, sheets: sheet ? [sheet] : [] };
  }
  if (!/\.(xlsx|xlsm)$/.test(lower)) throw new Error('format');
  const workbook = new window.ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const sheets = [];
  const pending = [];
  workbook.eachSheet((ws) => {
    if (ws.state && ws.state !== 'visible') return;
    const sheet = fromWorksheet(ws);
    if (sheet) pending.push([sheet, ws]);
  });
  for (const [sheet, ws] of pending) {
    await attachImages(sheet, ws, workbook);
    sheets.push(sheet);
  }
  return { name: baseName, sheets };
}
