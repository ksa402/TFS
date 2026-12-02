/**
 * Page planning and drawing. A sheet is measured in CSS pixels (96 per inch); a page plan says which
 * rows and columns go on each page and at what scale, and drawPage paints one page on a canvas.
 */

export const PAPER = { a4: [210, 297], a3: [297, 420] };
const mm = (v) => (v / 25.4) * 96;
const PAD = 3;
const INDENT_PX = 10.5;

const probe = document.createElement('canvas').getContext('2d');

const SERIF_FONTS = /^(times|cambria|georgia|garamond|palatino|book antiqua)/i;

function fontString(f, scale = 1) {
  const cleanName = String(f.name || 'Calibri').replace(/"/g, '');
  const sz = (f.vert ? f.sz * 0.68 : f.sz) * scale;
  const fallback = SERIF_FONTS.test(cleanName)
    ? '"Times New Roman", Cambria, Georgia, "IBM Plex Sans Arabic", serif'
    : 'Calibri, "Segoe UI", Arial, "IBM Plex Sans Arabic", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif';
  return `${f.i ? 'italic ' : ''}${f.b ? 'bold ' : ''}${(sz * 4) / 3}px "${cleanName}", ${fallback}`;
}

const hasRtl = (text) => /[\u0590-\u08FF]/.test(text);
const isMiddleV = (v) => v === 'middle' || v === 'center' || v === 'distributed' || v === 'justify';

/* ----------------------------------------------------- rich-text layout -- */

function measureSeg(ctx, text, f, scale) {
  ctx.font = fontString(f, scale);
  return ctx.measureText(text).width;
}

function trimLineEnd(segs) {
  const out = segs.map((s) => ({ ...s }));
  while (out.length) {
    const last = out[out.length - 1];
    const trimmed = last.t.replace(/\s+$/, '');
    if (trimmed.length === last.t.length) break;
    if (!trimmed) out.pop();
    else {
      last.t = trimmed;
      last.recalc = true;
      break;
    }
  }
  return out;
}

function finalizeLine(ctx, segs, defaultSz, scale) {
  const merged = [];
  for (const seg of segs) {
    if (!seg.t) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.f === seg.f) {
      prev.t += seg.t;
      prev.w = measureSeg(ctx, prev.t, prev.f, scale);
    } else {
      const w = seg.recalc || seg.w === undefined ? measureSeg(ctx, seg.t, seg.f, scale) : seg.w;
      merged.push({ t: seg.t, f: seg.f, w });
    }
  }
  const maxSz = merged.length ? Math.max(...merged.map((s) => s.f.sz * scale)) : defaultSz * scale;
  const lh = maxSz * 1.3 * (4 / 3);
  const width = merged.reduce((sum, s) => sum + s.w, 0);
  return { segs: merged, width, lh };
}

/**
 * Digits follow the file: plain 0-9 unless the cell's number format asks for Arabic-Indic digits.
 * With the "Arabic Excel digits" option on, the tool copies what Excel shows on Arabic Windows instead
 * (the "context" rule): a digit is Arabic-Indic when the nearest letter before it is Arabic, and, with no
 * letter before it, when the cell reads right-to-left. Checked against Excel's own PDF export.
 */
const NUMERALS = { arab: '٠١٢٣٤٥٦٧٨٩', arabext: '۰۱۲۳۴۵۶۷۸۹' };
const ARABIC_LETTER = /[؀-ٟٮ-ۯۺ-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const LATIN_LETTER = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;

function mapDigits(text, state, set) {
  let out = '';
  for (const ch of text) {
    if (state) {
      if (ch === '\n') state.native = state.start;
      else if (ARABIC_LETTER.test(ch)) state.native = true;
      else if (LATIN_LETTER.test(ch)) state.native = false;
    }
    out += (!state || state.native) && ch >= '0' && ch <= '9' ? set[ch.charCodeAt(0) - 48] : ch;
  }
  return out;
}

function shapeDigits(cell, opts) {
  if (!cell || !cell.t || !/[0-9]/.test(cell.t)) return cell;
  const context = !!(opts && opts.arabicDigits);
  if (!context && !cell.numeral) return cell;
  const set = NUMERALS[cell.numeral] || NUMERALS.arab;
  const fresh = () => (cell.numeral ? null : { start: !!cell.rtlOrder, native: !!cell.rtlOrder });
  let runs = cell.runs;
  if (runs && runs.length) {
    const state = fresh();
    runs = runs.map((run) => ({ ...run, t: mapDigits(String(run.t || ''), state, set) }));
  }
  return { ...cell, t: mapDigits(cell.t, fresh(), set), runs };
}

/** Splits cell text or rich-text runs into lines, respecting explicit newlines and optional word wrapping. */
function layoutCellLines(ctx, cell, maxWidth, scale = 1) {
  const rawRuns = cell.runs && cell.runs.length ? cell.runs : [{ t: cell.t, f: cell.f }];
  const paragraphs = [[]];
  for (const run of rawRuns) {
    const parts = String(run.t || '').split(/\r?\n/);
    parts.forEach((part, idx) => {
      if (idx > 0) paragraphs.push([]);
      if (part) paragraphs[paragraphs.length - 1].push({ t: part, f: run.f });
    });
  }

  const limit = Math.max(8, maxWidth);
  const lines = [];
  for (const para of paragraphs) {
    if (!para.length) {
      lines.push(finalizeLine(ctx, [], cell.f.sz, scale));
      continue;
    }
    if (!cell.wrap) {
      lines.push(finalizeLine(ctx, para, cell.f.sz, scale));
      continue;
    }
    let cur = [];
    let curW = 0;
    let afterWrap = false;
    for (const seg of para) {
      const tokens = seg.t.match(/\s+|\S+/g) || [];
      for (const tok of tokens) {
        const isSpace = /^\s+$/.test(tok);
        if (isSpace && afterWrap && !cur.length) continue;
        const w = measureSeg(ctx, tok, seg.f, scale);
        if (curW + w <= limit) {
          cur.push({ t: tok, f: seg.f, w });
          curW += w;
          afterWrap = false;
        } else if (isSpace) {
          lines.push(finalizeLine(ctx, trimLineEnd(cur), cell.f.sz, scale));
          cur = [];
          curW = 0;
          afterWrap = true;
        } else {
          if (cur.length) {
            lines.push(finalizeLine(ctx, trimLineEnd(cur), cell.f.sz, scale));
            cur = [];
            curW = 0;
          }
          if (w <= limit || tok.length <= 1) {
            cur.push({ t: tok, f: seg.f, w });
            curW = w;
          } else {
            let rem = tok;
            ctx.font = fontString(seg.f, scale);
            while (rem.length > 1 && ctx.measureText(rem).width > limit) {
              let cut = rem.length - 1;
              while (cut > 1 && ctx.measureText(rem.slice(0, cut)).width > limit) cut--;
              const piece = rem.slice(0, cut);
              lines.push(finalizeLine(ctx, [{ t: piece, f: seg.f, w: ctx.measureText(piece).width }], cell.f.sz, scale));
              rem = rem.slice(cut);
            }
            const rw = ctx.measureText(rem).width;
            cur = [{ t: rem, f: seg.f, w: rw }];
            curW = rw;
          }
          afterWrap = false;
        }
      }
    }
    lines.push(finalizeLine(ctx, cur, cell.f.sz, scale));
  }
  return lines;
}

/* ------------------------------------------------------------ measuring -- */

/** Fills in row heights that Excel works out by itself, then the cumulative positions. */
export function measureSheet(sheet) {
  if (sheet.colX) return sheet;
  const mergeMaster = new Map();
  const cellMerge = new Map();
  const slaves = new Set();
  for (const m of sheet.merges) {
    mergeMaster.set(`${m.r1},${m.c1}`, m);
    for (let r = m.r1; r <= m.r2; r++) {
      for (let c = m.c1; c <= m.c2; c++) {
        cellMerge.set(`${r},${c}`, m);
        if (r !== m.r1 || c !== m.c1) slaves.add(`${r},${c}`);
      }
    }
  }
  sheet.mergeMaster = mergeMaster;
  sheet.cellMerge = cellMerge;
  sheet.slaves = slaves;

  sheet.heights = sheet.rowH.map((h, r) => {
    if (h !== null) return h;
    let height = sheet.defaultRowH;
    sheet.rows[r].forEach((cell, c) => {
      if (!cell || !cell.t || slaves.has(`${r},${c}`)) return;
      const m = mergeMaster.get(`${r},${c}`);
      if (m && m.r1 !== m.r2) return;
      let cellW = sheet.colW[c];
      if (m) {
        cellW = 0;
        for (let mc = m.c1; mc <= m.c2; mc++) cellW += sheet.colW[mc];
      }
      const lineHeight = cell.f.sz * 1.36 * (4 / 3);
      if (cell.rot && !cell.wrap) {
        probe.font = fontString(cell.f);
        const along = cell.rot === 255 ? [...cell.t].length * lineHeight * 0.8 : probe.measureText(cell.t).width;
        const angle = cell.rot === 255 ? Math.PI / 2 : ((cell.rot > 90 ? cell.rot - 90 : cell.rot) * Math.PI) / 180;
        height = Math.max(height, Math.ceil(along * Math.sin(angle) + lineHeight * Math.cos(angle) + 6));
        return;
      }
      const lines = layoutCellLines(probe, cell, cellW - 2 * PAD - cell.indent * INDENT_PX);
      const totalH = lines.reduce((sum, ln) => sum + ln.lh, 0) + (lines.length > 1 ? 4 : 0);
      height = Math.max(height, totalH);
    });
    return Math.ceil(height);
  });

  sheet.colX = [0];
  sheet.colW.forEach((w, c) => sheet.colX.push(sheet.colX[c] + w));
  sheet.rowY = [0];
  sheet.heights.forEach((h, r) => sheet.rowY.push(sheet.rowY[r] + h));
  sheet.totalW = sheet.colX[sheet.nC];
  sheet.totalH = sheet.rowY[sheet.nR];
  sheet.headerRow = Math.max(0, sheet.rows.findIndex((cells) => cells.some((c) => c && c.t)));
  // rows repeated on every page: the sheet's own print titles when it has them, else its first row of text
  sheet.hFrom = sheet.titles ? sheet.titles.from : sheet.headerRow;
  sheet.hTo = sheet.titles ? sheet.titles.to : sheet.headerRow;
  return sheet;
}

/* ------------------------------------------------------------- planning -- */

function breaks(pos, from, to, firstLimit, restLimit, forced) {
  const out = [];
  let start = from;
  let limit = firstLimit;
  while (start < to) {
    let end = start + 1;
    while (end < to && pos[end + 1] - pos[start] <= limit && !(forced && forced.has(end))) end++;
    out.push([start, end]);
    start = end;
    limit = restLimit;
  }
  return out;
}

/** The header picture, shrunk if it would be wider than a bit over half the page. */
function headerBox(img, areaW) {
  const k = Math.min(1, (areaW * 0.55) / img.w);
  return { img, w: img.w * k, h: img.h * k };
}

function planFor(sheet, orientation, opts) {
  const [pw, ph] = PAPER[opts.paper];
  let [W, H] = [mm(pw), mm(ph)];
  if (orientation === 'landscape') [W, H] = [H, W];
  const margin = mm(opts.margin);
  const logo = sheet.headerImage ? headerBox(sheet.headerImage, W - 2 * margin) : null;
  const top = margin + (logo ? logo.h + mm(1.5) : 0);
  const areaW = W - 2 * margin;
  const areaH = H - top - margin;
  const fitX = Math.min(1, areaW / sheet.totalW);
  const fitY = Math.min(1, areaH / sheet.totalH);
  const scale = { width: fitX, height: fitY, page: Math.min(fitX, fitY), actual: 1 }[opts.fit];

  const header = sheet.rowY[sheet.hTo + 1] - sheet.rowY[sheet.hFrom];
  const wantRepeat = opts.repeat || !!sheet.titles;
  const flowsDown = opts.fit === 'width' || opts.fit === 'actual';
  const flowsAcross = opts.fit === 'height' || opts.fit === 'actual';
  const colRanges = flowsAcross ? breaks(sheet.colX, 0, sheet.nC, areaW / scale, areaW / scale) : [[0, sheet.nC]];
  const forced = sheet.breaks;
  let rowRanges = flowsDown ? breaks(sheet.rowY, 0, sheet.nR, areaH / scale, areaH / scale - (wantRepeat ? header : 0), forced) : [[0, sheet.nR]];
  const repeat = wantRepeat && flowsDown && rowRanges.length > 1;
  if (!repeat) rowRanges = flowsDown ? breaks(sheet.rowY, 0, sheet.nR, areaH / scale, areaH / scale, forced) : rowRanges;

  const total = colRanges.length * rowRanges.length;
  const pages = [];
  for (const [c0, c1] of colRanges) {
    for (const [r0, r1] of rowRanges) {
      const withHeader = repeat && r0 > sheet.hTo;
      const bodyH = sheet.rowY[r1] - sheet.rowY[r0] + (withHeader ? header : 0);
      const contentW = (sheet.colX[c1] - sheet.colX[c0]) * scale;
      const contentH = bodyH * scale;
      pages.push({
        sheet, r0, r1, c0, c1, withHeader, header, scale, W, H, logo, margin,
        ox: margin + (opts.center ? Math.max(0, (areaW - contentW) / 2) : 0),
        oy: top + (opts.center && total === 1 ? Math.max(0, (areaH - contentH) / 2) : 0),
        spanW: sheet.colX[c1] - sheet.colX[c0], spanH: bodyH,
      });
    }
  }
  return { orientation, scale, pages };
}

export function planSheet(sheet, opts) {
  measureSheet(sheet);
  if (opts.orientation !== 'auto') return planFor(sheet, opts.orientation, opts);
  const a = planFor(sheet, 'portrait', opts);
  const b = planFor(sheet, 'landscape', opts);
  if (Math.abs(a.scale - b.scale) > 1e-6) return a.scale > b.scale ? a : b;
  if (a.pages.length !== b.pages.length) return a.pages.length < b.pages.length ? a : b;
  return sheet.totalW > sheet.totalH ? b : a;
}

/* -------------------------------------------------------------- drawing -- */

function alignment(cell, rtl) {
  if (cell.h === 'left' || cell.h === 'fill') return 'left';
  if (cell.h === 'right') return 'right';
  if (cell.h === 'center' || cell.h === 'centerContinuous') return 'center';
  if (cell.num) return 'right';
  if (cell.h === 'general') return hasRtl(cell.t) ? 'right' : rtl ? 'right' : 'left';
  return rtl ? 'right' : 'left';
}

function strokeEdge(ctx, edge, x1, y1, x2, y2) {
  if (edge.dbl) {
    const dx = y1 === y2 ? 0 : 1.2;
    const dy = y1 === y2 ? 1.2 : 0;
    for (const k of [-1, 1]) strokeEdge(ctx, { ...edge, dbl: false, w: 1 }, x1 + dx * k, y1 + dy * k, x2 + dx * k, y2 + dy * k);
    return;
  }
  ctx.strokeStyle = edge.color;
  ctx.lineWidth = edge.w;
  ctx.setLineDash(edge.dash || []);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Chooses the winning border between two adjacent cells sharing an edge, matching Excel's precedence. */
function pickEdge(first, second) {
  if (!first) return second || null;
  if (!second) return first;
  if (first.dbl !== second.dbl) return second.dbl ? second : first;
  if (first.w !== second.w) return second.w >= first.w ? second : first;
  if (!!first.dash !== !!second.dash) return second.dash ? first : second;
  return second;
}

function cellBorderSide(sheet, r, c, side) {
  if (r < 0 || r >= sheet.nR || c < 0 || c >= sheet.nC) return null;
  const direct = sheet.rows[r]?.[c]?.bd?.[side];
  if (direct) return direct;
  const m = sheet.cellMerge.get(`${r},${c}`);
  if (!m) return null;
  if ((side === 't' && r === m.r1) || (side === 'b' && r === m.r2) || (side === 'l' && c === m.c1) || (side === 'r' && c === m.c2)) {
    return sheet.rows[m.r1]?.[m.c1]?.bd?.[side] || null;
  }
  return null;
}

/** Text turned by the cell's rotation: 1-90 up, 91-180 down, 255 letters stacked upright. Centred in the cell. */
function drawRotated(ctx, cell, x, y, w, h) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (cell.rot === 255) {
    const letters = [...cell.t.replace(/\s+/g, ' ')];
    const step = cell.f.sz * 1.2 * (4 / 3);
    letters.forEach((ch, i) => ctx.fillText(ch, 0, (i - (letters.length - 1) / 2) * step));
  } else {
    const angle = cell.rot > 90 ? cell.rot - 90 : -cell.rot;
    ctx.rotate((angle * Math.PI) / 180);
    ctx.fillText(cell.t.replace(/\r?\n/g, ' '), 0, 0);
  }
  ctx.restore();
}

function resolveAnchorBox(sheet, anc) {
  const clampCol = (c) => Math.max(0, Math.min(c, sheet.nC));
  const clampRow = (r) => Math.max(0, Math.min(r, sheet.nR));
  if (anc.kind === 'abs') return { x: anc.x, y: anc.y, w: anc.w, h: anc.h };
  if (anc.tl.col < 0 || anc.tl.row < 0 || anc.tl.col >= sheet.nC || anc.tl.row >= sheet.nR) return null;
  const x0 = sheet.colX[clampCol(anc.tl.col)] + anc.tl.dx;
  const y0 = sheet.rowY[clampRow(anc.tl.row)] + anc.tl.dy;
  if (anc.kind === 'two' && anc.br) {
    const x1 = sheet.colX[clampCol(anc.br.col)] + anc.br.dx;
    const y1 = sheet.rowY[clampRow(anc.br.row)] + anc.br.dy;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  return { x: x0, y: y0, w: anc.w, h: anc.h };
}

function tracePresetShape(ctx, prst, x, y, w, h, flipH, flipV) {
  ctx.beginPath();
  if (prst === 'line' || prst === 'straightConnector1') {
    const x1 = flipH ? x + w : x;
    const y1 = flipV ? y + h : y;
    const x2 = flipH ? x : x + w;
    const y2 = flipV ? y : y + h;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  } else if (prst === 'ellipse') {
    ctx.ellipse(x + w / 2, y + h / 2, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
  } else if (prst === 'roundRect') {
    const r = Math.min(w, h) * 0.18;
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function drawShapeItem(ctx, item, bx, by, bw, bh) {
  const x = bx + item.rx * bw;
  const y = by + item.ry * bh;
  const w = item.rw * bw;
  const h = item.rh * bh;
  if (w < 0 || h < 0) return;

  if ((item.fill || item.stroke) && (item.paths || item.prst)) {
    ctx.save();
    ctx.setLineDash([]);
    if (item.paths) {
      for (const cmds of item.paths) {
        ctx.beginPath();
        for (const cmd of cmds) {
          const op = cmd[0];
          if (op === 'M') ctx.moveTo(x + cmd[1] * w, y + cmd[2] * h);
          else if (op === 'L') ctx.lineTo(x + cmd[1] * w, y + cmd[2] * h);
          else if (op === 'C') ctx.bezierCurveTo(x + cmd[1] * w, y + cmd[2] * h, x + cmd[3] * w, y + cmd[4] * h, x + cmd[5] * w, y + cmd[6] * h);
          else if (op === 'Q') ctx.quadraticCurveTo(x + cmd[1] * w, y + cmd[2] * h, x + cmd[3] * w, y + cmd[4] * h);
          else if (op === 'Z') ctx.closePath();
        }
        if (item.fill) { ctx.fillStyle = item.fill; ctx.fill(); }
        if (item.stroke) { ctx.strokeStyle = item.stroke.color; ctx.lineWidth = item.stroke.w; ctx.stroke(); }
      }
    } else {
      tracePresetShape(ctx, item.prst, x, y, w, h, item.flipH, item.flipV);
      if (item.fill && item.prst !== 'line' && item.prst !== 'straightConnector1') { ctx.fillStyle = item.fill; ctx.fill(); }
      if (item.stroke) { ctx.strokeStyle = item.stroke.color; ctx.lineWidth = item.stroke.w; ctx.stroke(); }
    }
    ctx.restore();
  }

  if (item.text && w > 0 && h > 0) {
    const { insets, v, paras } = item.text;
    const tx = x + insets.l;
    const ty = y + insets.t;
    const tw = Math.max(4, w - insets.l - insets.r);
    const th = Math.max(4, h - insets.t - insets.b);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const laid = [];
    for (const p of paras) {
      const pseudo = { t: p.runs.map((r) => r.t).join(''), f: p.runs[0]?.f || { name: 'Calibri', sz: 10, color: '#000000' }, runs: p.runs, wrap: true };
      for (const ln of layoutCellLines(ctx, pseudo, tw)) laid.push({ ...ln, h: p.h });
    }
    const totalH = laid.reduce((s, l) => s + l.lh, 0);
    let cy = v === 'top' ? ty : isMiddleV(v) ? ty + (th - totalH) / 2 : ty + th - totalH;
    cy = Math.max(y, cy);
    for (const ln of laid) {
      let cx = ln.h === 'center' ? tx + (tw - ln.width) / 2 : ln.h === 'right' ? tx + tw - ln.width : tx;
      if (ln.h === 'left' && insets.l === 0 && tw > ln.width + 6) cx = x + (w - ln.width) / 2;
      const base = cy + ln.lh * 0.78;
      for (const seg of ln.segs) {
        ctx.font = fontString(seg.f);
        ctx.fillStyle = seg.f.color;
        ctx.direction = hasRtl(seg.t) ? 'rtl' : 'ltr';
        ctx.fillText(seg.t, cx, base);
        cx += seg.w;
      }
      cy += ln.lh;
    }
    ctx.restore();
  }
}

function drawBlock(ctx, page, rowFrom, rowTo, yOffset, opts, snap) {
  const { sheet } = page;
  const rtl = sheet.rtl;
  const { c0, c1, spanW } = page;
  const fx = (x, w) => (rtl ? spanW - (x - sheet.colX[c0]) - w : x - sheet.colX[c0]);
  const fy = (y) => y - sheet.rowY[rowFrom] + yOffset;
  const yMin = sheet.rowY[rowFrom];
  const yMax = sheet.rowY[rowTo];
  const blockH = yMax - yMin;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yOffset, spanW, blockH);
  ctx.clip();

  const rects = [];
  for (let r = rowFrom; r < rowTo; r++) {
    for (let c = c0; c < c1; c++) {
      const cell = sheet.rows[r][c];
      if (!cell && !sheet.mergeMaster.has(`${r},${c}`)) continue;
      if (sheet.slaves.has(`${r},${c}`) && !cell) continue;
      const x = sheet.colX[c];
      const w = sheet.colW[c];
      rects.push({ r, c, cell, x, y: sheet.rowY[r], w, h: sheet.heights[r], merged: null });
    }
  }
  const merged = [];
  for (const m of sheet.merges) {
    if (m.r2 < rowFrom || m.r1 >= rowTo || m.c2 < c0 || m.c1 >= c1) continue;
    const cell = sheet.rows[m.r1][m.c1];
    merged.push({ m, cell, x: sheet.colX[m.c1], y: sheet.rowY[m.r1], w: sheet.colX[m.c2 + 1] - sheet.colX[m.c1], h: sheet.rowY[m.r2 + 1] - sheet.rowY[m.r1] });
  }
  const plain = rects.filter((q) => !sheet.slaves.has(`${q.r},${q.c}`) && !sheet.mergeMaster.has(`${q.r},${q.c}`));

  // 1. fills (snapped to device-pixel boundaries so adjacent cells never show subpixel seams)
  for (const q of [...plain, ...merged]) {
    const cell = q.cell;
    if (!cell || !cell.fill) continue;
    const x1 = snap.x(fx(q.x, q.w));
    const x2 = snap.x(fx(q.x, q.w) + q.w);
    const y1 = snap.y(fy(q.y));
    const y2 = snap.y(fy(q.y) + q.h);
    ctx.fillStyle = cell.fill;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
  }

  // 2. gridlines
  if (opts.gridlines) {
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    ctx.beginPath();
    for (let r = rowFrom; r <= rowTo; r++) {
      ctx.moveTo(0, fy(sheet.rowY[r]));
      ctx.lineTo(spanW, fy(sheet.rowY[r]));
    }
    for (let c = c0; c <= c1; c++) {
      const x = rtl ? spanW - (sheet.colX[c] - sheet.colX[c0]) : sheet.colX[c] - sheet.colX[c0];
      ctx.moveTo(x, yOffset);
      ctx.lineTo(x, yOffset + blockH);
    }
    ctx.stroke();
    for (const q of merged) {
      ctx.fillStyle = q.cell?.fill || '#ffffff';
      ctx.fillRect(fx(q.x, q.w) + 1, fy(q.y) + 1, q.w - 2, q.h - 2);
    }
  }

  // 3. text (both plain and rich-text cells, with wrapping, vertical alignment and multi-line support)
  const emptyAt = (r, c) => c >= c0 && c < c1 && (!sheet.rows[r][c]?.t && !sheet.slaves.has(`${r},${c}`) && !sheet.mergeMaster.has(`${r},${c}`));
  for (const q of [...plain, ...merged]) {
    const cell = shapeDigits(q.cell, opts);
    if (!cell || !cell.t) continue;
    const isMerge = !!q.m;
    if (isMerge && (q.m.r1 < rowFrom || q.m.c1 < c0)) continue;

    const boxW = isMerge ? sheet.colX[Math.min(q.m.c2 + 1, c1)] - q.x : q.w;
    const boxH = isMerge ? sheet.rowY[Math.min(q.m.r2 + 1, rowTo)] - q.y : q.h;
    if (boxW <= 0 || boxH <= 0) continue;

    const align = alignment(cell, rtl);
    const own = fx(q.x, boxW);
    let left = own;
    let right = own + boxW;
    if (!cell.wrap && !isMerge) {
      const free = (step) => {
        let width = 0;
        for (let c = q.c + step; emptyAt(q.r, c); c += step) width += sheet.colW[c];
        return width;
      };
      const before = free(-1);
      const after = free(1);
      const spillLeft = rtl ? after : before;
      const spillRight = rtl ? before : after;
      if (align === 'left') right += spillRight;
      else if (align === 'right') left -= spillLeft;
    }
    const top = fy(q.y);
    const clipX = Math.max(left, 0);
    const clipW = Math.min(right, spanW) - clipX;
    if (clipW <= 0) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(clipX, top, clipW, boxH);
    ctx.clip();

    const indent = cell.indent * INDENT_PX;
    const inner = boxW - 2 * PAD - indent;
    if (cell.rot && !cell.wrap) {
      ctx.font = fontString(cell.f);
      ctx.fillStyle = cell.f.color;
      drawRotated(ctx, cell, own, top, boxW, boxH);
      ctx.restore();
      continue;
    }

    let fontScale = 1;
    let lines = layoutCellLines(ctx, cell, inner, 1);
    if (cell.shrink && !cell.wrap && lines.length === 1 && lines[0].width > inner && inner > 0) {
      fontScale = inner / lines[0].width;
      lines = layoutCellLines(ctx, cell, inner, fontScale);
    }

    const blockHeight = lines.reduce((sum, ln) => sum + ln.lh, 0);
    let y = cell.v === 'top' ? top + 2 : isMiddleV(cell.v) ? top + (boxH - blockHeight) / 2 : top + boxH - blockHeight - 2;
    y = Math.max(top + 1, y);

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    for (const ln of lines) {
      const baseline = y + ln.lh * 0.78;
      const lineRtl = rtl && ln.segs.some((s) => hasRtl(s.t));
      let x;
      if (align === 'left') x = own + PAD + indent;
      else if (align === 'right') x = own + boxW - PAD - indent - ln.width;
      else x = own + (boxW - ln.width) / 2;

      const ordered = lineRtl ? [...ln.segs].reverse() : ln.segs;
      for (const seg of ordered) {
        ctx.font = fontString(seg.f, fontScale);
        ctx.fillStyle = seg.f.color;
        ctx.direction = hasRtl(seg.t) ? 'rtl' : 'ltr';
        const dy = seg.f.vert === 'superscript' ? -ln.lh * 0.28 : seg.f.vert === 'subscript' ? ln.lh * 0.15 : 0;
        ctx.fillText(seg.t, x, baseline + dy);
        if (seg.f.u || seg.f.s) {
          const lineY = seg.f.s ? baseline + dy - seg.f.sz * fontScale * 0.42 : baseline + dy + 1.5;
          ctx.fillRect(x, lineY, seg.w, Math.max(1, seg.f.sz * fontScale * 0.08));
        }
        x += seg.w;
      }
      y += ln.lh;
    }
    ctx.restore();
  }

  // 4. borders (resolved per grid segment so interior merge lines are hidden and shared edges follow Excel priority)
  const sameMerge = (r1, c1, r2, c2) => {
    const m1 = sheet.cellMerge.get(`${r1},${c1}`);
    return !!m1 && m1 === sheet.cellMerge.get(`${r2},${c2}`);
  };
  for (let r = rowFrom; r <= rowTo; r++) {
    const y = fy(sheet.rowY[r]);
    for (let c = c0; c < c1; c++) {
      if (r > rowFrom && r < rowTo && sameMerge(r - 1, c, r, c)) continue;
      const above = r > 0 ? cellBorderSide(sheet, r - 1, c, 'b') : null;
      const below = r < sheet.nR ? cellBorderSide(sheet, r, c, 't') : null;
      const edge = pickEdge(above, below);
      if (!edge) continue;
      const x = fx(sheet.colX[c], sheet.colW[c]);
      strokeEdge(ctx, edge, x, y, x + sheet.colW[c], y);
    }
  }
  for (let c = c0; c <= c1; c++) {
    const x = rtl ? spanW - (sheet.colX[c] - sheet.colX[c0]) : sheet.colX[c] - sheet.colX[c0];
    for (let r = rowFrom; r < rowTo; r++) {
      if (c > c0 && c < c1 && sameMerge(r, c - 1, r, c)) continue;
      const leftSide = rtl ? 'l' : 'r';
      const rightSide = rtl ? 'r' : 'l';
      const before = c > 0 ? cellBorderSide(sheet, r, c - 1, leftSide) : null;
      const after = c < sheet.nC ? cellBorderSide(sheet, r, c, rightSide) : null;
      const edge = pickEdge(before, after);
      if (!edge) continue;
      const y = fy(sheet.rowY[r]);
      strokeEdge(ctx, edge, x, y, x, y + sheet.heights[r]);
    }
  }

  // 5. vector shapes, badges, accent bars, textboxes and pictures placed on the sheet
  for (const anc of sheet.shapes || []) {
    const box = resolveAnchorBox(sheet, anc);
    if (!box || box.y + box.h < yMin || box.y > yMax) continue;
    const bx = fx(box.x, box.w);
    const by = fy(box.y);
    for (const item of anc.items) drawShapeItem(ctx, item, bx, by, box.w, box.h);
  }
  for (const img of sheet.images || []) {
    const x0 = sheet.colX[Math.min(img.tl.col, sheet.nC)] + img.tl.dx;
    const y0 = sheet.rowY[Math.min(img.tl.row, sheet.nR)] + img.tl.dy;
    const w = img.br ? sheet.colX[Math.min(img.br.col, sheet.nC)] + img.br.dx - x0 : img.w;
    const h = img.br ? sheet.rowY[Math.min(img.br.row, sheet.nR)] + img.br.dy - y0 : img.h;
    if (w <= 0 || h <= 0 || y0 + h < yMin || y0 > yMax) continue;
    ctx.drawImage(img.bitmap, fx(x0, w), fy(y0), w, h);
  }
  for (const item of sheet.charts || []) {
    const x0 = sheet.colX[Math.min(item.tl.col, sheet.nC)] + item.tl.dx;
    const y0 = sheet.rowY[Math.min(item.tl.row, sheet.nR)] + item.tl.dy;
    const w = item.br ? sheet.colX[Math.min(item.br.col, sheet.nC)] + item.br.dx - x0 : item.w;
    const h = item.br ? sheet.rowY[Math.min(item.br.row, sheet.nR)] + item.br.dy - y0 : item.h;
    if (w <= 0 || h <= 0 || y0 + h < yMin || y0 > yMax) continue;
    drawChart(ctx, item, fx(x0, w), fy(y0), w, h, sheet.rtl, (t) => shapeDigits({ t, rtlOrder: sheet.rtl }, opts).t);
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ charts -- */

const CHART_FONT = 'Calibri, "Segoe UI", Arial, "IBM Plex Sans Arabic", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif';
const CHART_TEXT = '#595959';
const DASHES = { dash: [4, 3], sysDash: [3, 1], sysDot: [1, 1], dot: [1, 2], dashDot: [4, 2, 1, 2], lgDash: [8, 3], lgDashDot: [8, 3, 1, 3], sysDashDot: [3, 1, 1, 1] };

function strokeWith(ctx, line) {
  ctx.strokeStyle = line.color;
  ctx.lineWidth = line.w;
  ctx.setLineDash((DASHES[line.dash] || []).map((d) => d * Math.max(1, line.w)));
}

function drawMarker(ctx, m, x, y) {
  const r = m.size / 2;
  ctx.beginPath();
  if (m.symbol === 'square') ctx.rect(x - r, y - r, r * 2, r * 2);
  else if (m.symbol === 'diamond') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (m.symbol === 'triangle') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r); ctx.lineTo(x - r, y + r); ctx.closePath(); }
  else ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = m.fill;
  ctx.fill();
  if (m.line) { strokeWith(ctx, { ...m.line, w: Math.min(m.line.w, 1.5) }); ctx.setLineDash([]); ctx.stroke(); }
}

/** A smooth curve through the points, like Excel's "smoothed line". */
function tracePath(ctx, pts, smooth) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (!smooth || pts.length < 3) { for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); return; }
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const t = 1 / 6;
    ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t, p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t, p2[0], p2[1]);
  }
}

function fitText(ctx, text, width) {
  let t = text;
  while (t.length > 2 && ctx.measureText(t).width > width) t = t.slice(0, -2);
  return t === text ? t : t + '…';
}

function drawPie(ctx, g, plot, sh) {
  const s = g.series[0];
  const vals = s.ys.map((v) => Math.max(0, v || 0));
  const sum = vals.reduce((a, b) => a + b, 0) || 1;
  const r = Math.min(plot.w, plot.h) * 0.46;
  const cx = plot.x + plot.w / 2;
  const cy = plot.y + plot.h / 2;
  const hole = g.type === 'doughnut' ? g.hole : 0;
  const accents = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
  let a0 = -Math.PI / 2 + (g.firstAngle * Math.PI) / 180;
  vals.forEach((v, i) => {
    const a1 = a0 + (v / sum) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1, false);
    if (hole) ctx.arc(cx, cy, r * hole, a1, a0, true);
    else ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fillStyle = s.points[i] || (s.vary || g.series.length === 1 ? accents[i % 6] : s.fill);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([]);
    ctx.stroke();
    if ((s.labels.pct || s.labels.val || s.labels.cat) && v > 0) {
      const mid = (a0 + a1) / 2;
      const rr = hole ? (r * (1 + hole)) / 2 : r * 0.65;
      const parts = [];
      if (s.labels.cat) parts.push(s.cats[i] || '');
      if (s.labels.val) parts.push(s.texts[i]);
      if (s.labels.pct) parts.push(`${Math.round((v / sum) * 100)}%`);
      ctx.fillStyle = '#262626';
      ctx.textAlign = 'center';
      ctx.fillText(sh(parts.join(' ')), cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr);
    }
    a0 = a1;
  });
}

/** Axes, gridlines and series of one bar / line / area / scatter group. */
function drawAxesGroup(ctx, g, box, fs, sh) {
  const horizontalBars = g.type === 'bar' && g.dir === 'bar';
  const valAx = g.valAx;
  const hAx = g.type === 'scatter' ? g.xAx : horizontalBars ? valAx : g.catAx;
  const vAx = g.type === 'scatter' ? g.valAx : horizontalBars ? g.catAx : valAx;
  const labelsOf = (ax) => (!ax || ax.deleted || ax.noLabels ? [] : ax.ticks ? ax.ticks.map((t) => sh(t.label)) : ax.labels.map((l) => sh(l)));
  const vLabels = labelsOf(vAx);
  const hLabels = labelsOf(hAx);
  const vW = vLabels.length ? Math.max(...vLabels.map((t) => ctx.measureText(t).width)) + fs * 0.6 : 0;
  const hH = hLabels.length ? fs * 1.6 : 0;
  // the vertical axis sits where the horizontal one starts; a reversed horizontal axis moves it to the right
  const vOnRight = !!(hAx && hAx.reverse);
  const hOnTop = !!(vAx && vAx.reverse);
  const area = {
    x: box.x + (vOnRight ? 0 : vW),
    y: box.y + (hOnTop ? hH : fs * 0.5),
    w: box.w - vW,
    h: box.h - hH - fs * 0.5,
  };
  if (hAx && hAx.ticks && hLabels.length) {
    // the end labels of a value axis are centred on the edge: keep them inside the chart
    const pad = Math.max(...hLabels.map((t) => ctx.measureText(t).width)) / 2;
    if (vOnRight) { area.x += pad; area.w -= pad; } else area.w -= pad;
  }
  const valuePos = (ax, v, start, length) => {
    const t = (v - ax.scale.min) / (ax.scale.max - ax.scale.min);
    return start + (ax.reverse ? 1 - t : t) * length;
  };
  const catCount = g.catAx ? Math.max(1, g.catAx.count) : 1;
  const between = !g.catAx || g.catAx.between || g.type === 'bar';
  const catPos = (i, start, length) => {
    const t = between ? (i + 0.5) / catCount : catCount > 1 ? i / (catCount - 1) : 0.5;
    return start + (g.catAx && g.catAx.reverse ? 1 - t : t) * length;
  };
  const X = (v, i) => (g.type === 'scatter' ? valuePos(hAx, v, area.x, area.w) : horizontalBars ? valuePos(valAx, v, area.x, area.w) : catPos(i, area.x, area.w));
  const Y = (v, i) => (horizontalBars ? catPos(i, area.y, area.h) : area.y + area.h - (valuePos(vAx, v, area.y, area.h) - area.y));

  // gridlines
  const gridLines = (ax, horizontal) => {
    if (!ax || !ax.grid) return;
    strokeWith(ctx, { ...ax.grid, w: Math.max(0.75, ax.grid.w) });
    ctx.beginPath();
    if (ax.ticks) {
      for (const t of ax.ticks) {
        if (horizontal) { const y = Y(t.v); ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y); }
        else { const x = X(t.v); ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h); }
      }
    } else {
      for (let i = 0; i <= catCount; i++) {
        const t = i / catCount;
        if (horizontal) { const y = area.y + t * area.h; ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y); }
        else { const x = area.x + t * area.w; ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h); }
      }
    }
    ctx.stroke();
  };
  gridLines(vAx, true);
  gridLines(hAx, false);
  ctx.setLineDash([]);

  // tick labels
  ctx.fillStyle = CHART_TEXT;
  ctx.textBaseline = 'middle';
  if (vLabels.length) {
    ctx.textAlign = vOnRight ? 'left' : 'right';
    const lx = vOnRight ? area.x + area.w + fs * 0.4 : area.x - fs * 0.4;
    vLabels.forEach((t, i) => ctx.fillText(t, lx, vAx.ticks ? Y(vAx.ticks[i].v) : catPos(i, area.y, area.h)));
  }
  if (hLabels.length) {
    ctx.textAlign = 'center';
    const ly = hOnTop ? area.y - fs * 0.8 : area.y + area.h + fs * 0.85;
    const slot = hAx.ticks ? area.w / Math.max(1, hAx.ticks.length - 1) : area.w / catCount;
    hLabels.forEach((t, i) => ctx.fillText(fitText(ctx, t, slot * 1.05), hAx.ticks ? X(hAx.ticks[i].v) : catPos(i, area.x, area.w), ly));
  }

  // series
  const n = g.series.length;
  const stacked = /stacked/i.test(g.grouping);
  const percent = /percent/i.test(g.grouping);
  const totals = [];
  if (percent) for (let i = 0; i < catCount; i++) totals[i] = g.series.reduce((a, s) => a + Math.abs(s.ys[i] || 0), 0) || 1;
  const base = [];
  const baseNeg = [];
  if (g.type === 'bar') {
    const slot = (horizontalBars ? area.h : area.w) / catCount;
    const lanes = stacked ? 1 : n;
    const over = stacked ? 0 : Math.max(-1, Math.min(1, g.overlap));
    const bw = slot / (lanes - (lanes - 1) * over + g.gap);
    const cluster = bw * (lanes - (lanes - 1) * over);
    const zero = (v) => (horizontalBars ? X(v) : Y(v));
    g.series.forEach((s, si) => {
      for (let i = 0; i < catCount; i++) {
        let v = s.ys[i];
        if (v === null || v === undefined) continue;
        if (percent) v /= totals[i];
        let from = 0;
        if (stacked) { const b = v >= 0 ? base : baseNeg; from = b[i] || 0; b[i] = from + v; }
        const centre = catPos(i, horizontalBars ? area.y : area.x, horizontalBars ? area.h : area.w);
        const lane = stacked ? 0 : (g.catAx && g.catAx.reverse) !== horizontalBars ? lanes - 1 - si : si;
        const start = centre - cluster / 2 + lane * bw * (1 - over);
        const a = zero(from);
        const b = zero(from + v);
        ctx.fillStyle = s.points[i] || (s.vary && n === 1 ? ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'][i % 6] : s.fill);
        if (horizontalBars) ctx.fillRect(Math.min(a, b), start, Math.abs(b - a), bw);
        else ctx.fillRect(start, Math.min(a, b), bw, Math.abs(b - a));
        if (s.line) { strokeWith(ctx, { ...s.line, w: Math.min(s.line.w, 1.5) }); if (horizontalBars) ctx.strokeRect(Math.min(a, b), start, Math.abs(b - a), bw); else ctx.strokeRect(start, Math.min(a, b), bw, Math.abs(b - a)); ctx.setLineDash([]); }
        if (s.labels.val) {
          ctx.fillStyle = '#404040';
          ctx.textAlign = 'center';
          if (horizontalBars) { ctx.textAlign = b >= a ? 'left' : 'right'; ctx.fillText(sh(s.texts[i]), b + (b >= a ? 3 : -3), start + bw / 2); }
          else ctx.fillText(sh(s.texts[i]), start + bw / 2, Math.min(a, b) - fs * 0.7);
        }
      }
    });
  } else {
    g.series.forEach((s) => {
      const pts = [];
      for (let i = 0; i < s.ys.length; i++) {
        let v = s.ys[i];
        if (v === null || v === undefined || (g.type === 'scatter' && s.xs[i] === null)) { if (g.type !== 'scatter') pts.push(null); continue; }
        if (percent) v /= totals[i] || 1;
        if (stacked) { base[i] = (base[i] || 0) + v; v = base[i]; }
        const xv = g.type === 'scatter' ? s.xs[i] : null;
        pts.push([X(xv, i), Y(v, i), i]);
      }
      const runs = [];
      let cur = [];
      for (const p of pts) { if (p) cur.push(p); else if (cur.length) { runs.push(cur); cur = []; } }
      if (cur.length) runs.push(cur);
      ctx.save();
      ctx.beginPath();
      ctx.rect(area.x - 4, area.y - 4, area.w + 8, area.h + 8);
      ctx.clip();
      if (g.type === 'area') {
        for (const run of runs) {
          ctx.beginPath();
          tracePath(ctx, run, false);
          ctx.lineTo(run[run.length - 1][0], Y(0));
          ctx.lineTo(run[0][0], Y(0));
          ctx.closePath();
          ctx.fillStyle = s.fill;
          ctx.fill();
        }
      } else if (s.line) {
        strokeWith(ctx, { ...s.line, w: s.line.w || s.lineW });
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const run of runs) { if (run.length < 2) continue; ctx.beginPath(); tracePath(ctx, run, s.smooth); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      if (s.trend && g.type === 'scatter' || s.trend && g.type === 'line') {
        const data = pts.filter(Boolean).map((p) => [g.type === 'scatter' ? s.xs[p[2]] : p[2] + 1, s.ys[p[2]]]);
        if (data.length > 1) {
          const k = data.length;
          const sx = data.reduce((a, d) => a + d[0], 0);
          const sy = data.reduce((a, d) => a + d[1], 0);
          const sxx = data.reduce((a, d) => a + d[0] * d[0], 0);
          const sxy = data.reduce((a, d) => a + d[0] * d[1], 0);
          const slope = (k * sxy - sx * sy) / (k * sxx - sx * sx || 1);
          const icpt = (sy - slope * sx) / k;
          const xsSorted = data.map((d) => d[0]).sort((a, b) => a - b);
          const at = (x) => (g.type === 'scatter' ? [X(x), Y(slope * x + icpt)] : [catPos(x - 1, area.x, area.w), Y(slope * x + icpt)]);
          const p1 = at(xsSorted[0]);
          const p2 = at(xsSorted[xsSorted.length - 1]);
          strokeWith(ctx, s.trend.line || { color: s.fill, w: 2, dash: 'sysDot' });
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (s.marker) for (const p of pts) if (p) drawMarker(ctx, s.marker, p[0], p[1]);
      ctx.restore();
      if (s.labels.val) {
        ctx.fillStyle = '#404040';
        ctx.textAlign = 'center';
        for (const p of pts) if (p) ctx.fillText(sh(s.texts[p[2]]), p[0], p[1] - fs * 0.9);
      }
    });
  }

  // axis lines, drawn last so they sit on top of the bars
  const axisLine = (ax, horizontal) => {
    if (!ax || ax.deleted || !ax.line) return;
    strokeWith(ctx, ax.line);
    ctx.beginPath();
    if (horizontal) { const y = hOnTop ? area.y : area.y + area.h; ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y); }
    else { const x = vOnRight ? area.x + area.w : area.x; ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h); }
    ctx.stroke();
    ctx.setLineDash([]);
  };
  axisLine(hAx, true);
  axisLine(vAx, false);
}

/** Draws a chart into the box (x, y, w, h), in sheet pixels. */
function drawChart(ctx, spec, x, y, w, h, _mirror, shape) {
  const chart = spec.chart || spec;
  const sh = shape || ((t) => t);
  const fs = 12; // Excel's default chart text: 9 pt
  ctx.save();
  const radius = chart.rounded ? Math.min(10, w / 10, h / 10) : 0;
  ctx.beginPath();
  if (radius && ctx.roundRect) ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, radius);
  else ctx.rect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (chart.bg) { ctx.fillStyle = chart.bg; ctx.fill(); }
  if (chart.border) { strokeWith(ctx, chart.border); ctx.stroke(); ctx.setLineDash([]); }
  ctx.clip();
  ctx.font = `${fs}px ${CHART_FONT}`;
  ctx.textBaseline = 'middle';

  let top = y + fs * 0.8;
  if (chart.title) {
    ctx.font = `${fs * 1.55}px ${CHART_FONT}`;
    ctx.fillStyle = CHART_TEXT;
    ctx.textAlign = 'center';
    ctx.fillText(fitText(ctx, sh(chart.title), w * 0.95), x + w / 2, y + fs * 1.5);
    ctx.font = `${fs}px ${CHART_FONT}`;
    top = y + fs * 3;
  }
  let plot = { x: x + fs * 0.8, y: top, w: w - fs * 1.6, h: y + h - top - fs * 0.8 };

  // legend
  const g0 = chart.groups[0];
  const pieLike = g0.type === 'pie' || g0.type === 'doughnut';
  const accents = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
  const items = pieLike
    ? g0.series[0].cats.map((t, i) => ({ text: t || String(i + 1), color: g0.series[0].points[i] || accents[i % 6], line: false }))
    : chart.groups.flatMap((g) => g.series.map((s) => ({ text: s.name, color: g.type === 'line' || g.type === 'scatter' ? (s.line ? s.line.color : s.marker ? s.marker.fill : s.fill) : s.fill, line: g.type === 'line' || g.type === 'scatter' })));
  const lp = chart.legend;
  if (lp && items.length) {
    const key = fs * 0.65;
    const widths = items.map((it) => ctx.measureText(sh(it.text)).width + key * (it.line ? 3 : 1.6));
    const paint = (it, lx, ly) => {
      if (it.line) { ctx.strokeStyle = it.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + key * 2.2, ly); ctx.stroke(); }
      else { ctx.fillStyle = it.color; ctx.fillRect(lx, ly - key / 2, key, key); }
      ctx.fillStyle = CHART_TEXT;
      ctx.textAlign = 'left';
      ctx.fillText(sh(it.text), lx + key * (it.line ? 2.8 : 1.5), ly);
    };
    if (lp === 'r' || lp === 'l') {
      const lw = Math.min(w * 0.4, Math.max(...widths) + fs);
      const lx = lp === 'r' ? x + w - lw : x + fs * 0.6;
      const rowH = fs * 1.5;
      let ly = plot.y + (plot.h - rowH * items.length) / 2 + rowH / 2;
      for (const it of items) { paint(it, lx, ly); ly += rowH; }
      plot = { x: lp === 'r' ? plot.x : plot.x + lw, y: plot.y, w: plot.w - lw, h: plot.h };
    } else {
      const gapW = fs;
      const total = widths.reduce((a, b) => a + b + gapW, -gapW);
      let lx = x + (w - total) / 2;
      const ly = lp === 't' ? plot.y + fs * 0.5 : y + h - fs * 1.2;
      items.forEach((it, i) => { paint(it, lx, ly); lx += widths[i] + gapW; });
      plot = lp === 't' ? { ...plot, y: plot.y + fs * 1.6, h: plot.h - fs * 1.6 } : { ...plot, h: plot.h - fs * 1.8 };
    }
  }

  for (const g of chart.groups) {
    if (g.type === 'pie' || g.type === 'doughnut') drawPie(ctx, g, plot, sh);
    else drawAxesGroup(ctx, g, plot, fs, sh);
  }
  ctx.restore();
}

/** Paints one planned page. `dpi` is the output resolution; the canvas is sized to the paper. */
export function drawPage(canvas, page, dpi, opts) {
  const k = dpi / 96;
  canvas.width = Math.round(page.W * k);
  canvas.height = Math.round(page.H * k);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (page.logo) {
    const { img, w, h } = page.logo;
    const left = img.align === 'L' ? page.margin : img.align === 'C' ? (page.W - w) / 2 : page.W - page.margin - w;
    ctx.drawImage(img.bitmap, left * k, page.margin * k, w * k, h * k);
  }
  const tx = page.ox * k;
  const ty = page.oy * k;
  const ts = page.scale * k;
  const snap = {
    x: (v) => (Math.round(tx + v * ts) - tx) / ts,
    y: (v) => (Math.round(ty + v * ts) - ty) / ts,
  };
  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(ts, ts);
  const { sheet } = page;
  let offset = 0;
  if (page.withHeader) {
    drawBlock(ctx, page, sheet.hFrom, sheet.hTo + 1, 0, opts, snap);
    offset = page.header;
  }
  drawBlock(ctx, page, page.r0, page.r1, offset, opts, snap);
  ctx.restore();
}
