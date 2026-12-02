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
 * Excel (on Arabic Windows) writes digits the "context" way: a digit takes the Arabic-Indic form when the
 * nearest letter before it is Arabic; with no letter before it, only when the cell's reading order is
 * right-to-left. Sheet direction and font do not matter. Checked against Excel's own PDF export.
 */
const INDIC = '٠١٢٣٤٥٦٧٨٩';
const ARABIC_LETTER = /[؀-ٟٮ-ۯۺ-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const LATIN_LETTER = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ]/;

function contextDigits(text, state) {
  let out = '';
  for (const ch of text) {
    if (ch === '\n') state.native = state.start;
    else if (ARABIC_LETTER.test(ch)) state.native = true;
    else if (LATIN_LETTER.test(ch)) state.native = false;
    out += state.native && ch >= '0' && ch <= '9' ? INDIC[ch.charCodeAt(0) - 48] : ch;
  }
  return out;
}

function shapeDigits(cell) {
  if (!cell || !cell.t || !/[0-9]/.test(cell.t)) return cell;
  const fresh = () => ({ start: !!cell.rtlOrder, native: !!cell.rtlOrder });
  const runs = cell.runs && cell.runs.length ? (() => {
    const state = fresh();
    return cell.runs.map((run) => ({ ...run, t: contextDigits(String(run.t || ''), state) }));
  })() : cell.runs;
  return { ...cell, t: contextDigits(cell.t, fresh()), runs };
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
    const cell = shapeDigits(q.cell);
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
    drawChart(ctx, item, fx(x0, w), fy(y0), w, h, sheet.rtl, (t) => shapeDigits({ t, rtlOrder: sheet.rtl }).t);
  }

  ctx.restore();
}

/* ------------------------------------------------------------------ charts -- */

const CHART_FONT = '"Segoe UI", Calibri, Arial, "IBM Plex Sans Arabic", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif';
const CHART_PALETTE = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];

function chartNumber(v, format) {
  if (v === null || v === undefined) return '';
  return /^0+$/.test(format || '') ? String(Math.round(v)) : String(Math.round(v * 100) / 100);
}

/** Draws a bar, pie or doughnut chart into the box (x, y, w, h); `mirror` flips the plot for right-to-left sheets. */
function drawChart(ctx, spec, x, y, w, h, mirror, shape) {
  const chart = spec.chart || spec;
  const sh = shape || ((t) => t);
  const palette = (i) => CHART_PALETTE[i % CHART_PALETTE.length];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = chart.bg || '#fff';
  ctx.fillRect(x, y, w, h);
  const fs = Math.max(9, Math.min(h * 0.05, 14));
  ctx.font = `${fs}px ${CHART_FONT}`;
  ctx.textBaseline = 'middle';

  const names = chart.cats.length ? chart.cats : chart.series[0].vals.map((_, i) => String(i + 1));
  const items = chart.kind === 'bar' || chart.kind === 'line'
    ? chart.series.map((s, i) => ({ text: s.name, color: s.color || palette(i) }))
    : names.map((t, i) => ({ text: t, color: chart.series[0].points[i] || palette(i) }));
  const lp = chart.legend;
  let plot = { x: x + w * 0.04, y: y + h * 0.05, w: w * 0.92, h: h * 0.9 };
  if (lp && items.length) {
    const sw = fs * 0.6;
    const widths = items.map((it) => ctx.measureText(sh(it.text)).width);
    if (lp === 'r' || lp === 'l') {
      const lw = Math.max(...widths) + sw * 2.6;
      const lx = lp === 'r' ? x + w - lw - w * 0.03 : x + w * 0.03;
      const rowH = fs * 1.7;
      let ly = y + (h - rowH * items.length) / 2;
      for (const it of items) {
        ctx.fillStyle = it.color;
        ctx.fillRect(lx, ly + rowH / 2 - sw / 2, sw, sw);
        ctx.fillStyle = '#595959';
        ctx.textAlign = 'left';
        ctx.fillText(sh(it.text), lx + sw * 1.6, ly + rowH / 2);
        ly += rowH;
      }
      plot = lp === 'r'
        ? { x: x + w * 0.03, y: plot.y, w: w - lw - w * 0.09, h: plot.h }
        : { x: x + lw + w * 0.06, y: plot.y, w: w - lw - w * 0.09, h: plot.h };
    } else {
      const total = widths.reduce((a, b) => a + b + sw * 3.4, 0);
      let lx = x + (w - total) / 2;
      const ly = lp === 't' ? y + fs * 1.2 : y + h - fs * 1.2;
      const order = [...items.keys()];
      if (mirror) order.reverse();
      for (const i of order) {
        ctx.fillStyle = items[i].color;
        ctx.fillRect(lx, ly - sw / 2, sw, sw);
        ctx.fillStyle = '#595959';
        ctx.textAlign = 'left';
        ctx.fillText(sh(items[i].text), lx + sw * 1.6, ly);
        lx += widths[i] + sw * 3.4;
      }
      plot = lp === 't'
        ? { x: plot.x, y: y + fs * 2.6, w: plot.w, h: h - fs * 2.6 - h * 0.03 }
        : { x: plot.x, y: plot.y, w: plot.w, h: h - fs * 2.6 - h * 0.03 };
    }
  }

  if (chart.kind === 'pie' || chart.kind === 'doughnut') {
    const s = chart.series[0];
    const vals = s.vals.map((v) => Math.max(0, v || 0));
    const sum = vals.reduce((a, b) => a + b, 0) || 1;
    const r = Math.min(plot.w, plot.h) * 0.46;
    const cx = plot.x + plot.w / 2;
    const cy = plot.y + plot.h / 2;
    const hole = chart.kind === 'doughnut' ? chart.hole : 0;
    const dir = 1;
    let a0 = -Math.PI / 2;
    vals.forEach((v, i) => {
      const a1 = a0 + (v / sum) * Math.PI * 2 * dir;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1, false);
      ctx.arc(cx, cy, r * hole, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = s.points[i] || palette(i);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if ((chart.showPercent || chart.showVal) && v > 0) {
        const mid = (a0 + a1) / 2;
        const rr = (r * (1 + hole)) / 2;
        ctx.fillStyle = '#262626';
        ctx.textAlign = 'center';
        ctx.fillText(sh(chart.showPercent ? `${Math.round((v / sum) * 100)}%` : chartNumber(v, s.format)), cx + Math.cos(mid) * rr, cy + Math.sin(mid) * rr);
      }
      a0 = a1;
    });
  } else {
    const cats = Math.max(1, chart.catCount, chart.cats.length, ...chart.series.map((s) => s.count));
    const n = chart.series.length;
    const max = Math.max(1, ...chart.series.flatMap((s) => s.vals.map((v) => v || 0))) * 1.12;
    const area = { x: plot.x, y: plot.y + fs * 1.4, w: plot.w, h: plot.h - fs * 2.8 };
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= cats; i++) {
      const gx = area.x + (area.w * i) / cats;
      ctx.moveTo(gx, area.y);
      ctx.lineTo(gx, area.y + area.h);
    }
    ctx.moveTo(area.x, area.y + area.h);
    ctx.lineTo(area.x + area.w, area.y + area.h);
    ctx.stroke();
    const catW = area.w / cats;
    const over = -Math.min(0, chart.overlap);
    const bw = catW / (n + (n - 1) * over + chart.gap);
    const clusterW = bw * (n + (n - 1) * over);
    for (let c = 0; c < cats; c++) {
      const col = mirror ? cats - 1 - c : c;
      const left = area.x + catW * col + (catW - clusterW) / 2;
      chart.series.forEach((s, si) => {
        const v = s.vals[c];
        if (v === null || v === undefined) return;
        const slot = mirror ? n - 1 - si : si;
        const bx = left + slot * bw * (1 + over);
        const bh = (v / max) * area.h;
        ctx.fillStyle = s.color || palette(si);
        ctx.fillRect(bx, area.y + area.h - bh, bw, bh);
        if (chart.showVal) {
          ctx.fillStyle = '#404040';
          ctx.textAlign = 'center';
          ctx.fillText(sh(chartNumber(v, s.format)), bx + bw / 2, area.y + area.h - bh - fs * 0.7);
        }
      });
      const label = chart.cats[c];
      if (label) {
        ctx.fillStyle = '#595959';
        ctx.textAlign = 'center';
        let t = sh(label);
        while (t.length > 3 && ctx.measureText(t).width > catW * 0.96) t = t.slice(0, -2);
        ctx.fillText(t, area.x + catW * col + catW / 2, area.y + area.h + fs * 1.2);
      }
    }
  }
  if (chart.border) {
    ctx.strokeStyle = chart.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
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
