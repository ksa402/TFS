/**
 * Page planning and drawing. A sheet is measured in CSS pixels (96 per inch); a page plan says which
 * rows and columns go on each page and at what scale, and drawPage paints one page on a canvas.
 */

export const PAPER = { a4: [210, 297], a3: [297, 420] };
const mm = (v) => (v / 25.4) * 96;
const PAD = 3;

const probe = document.createElement('canvas').getContext('2d');

function fontString(f) {
  return `${f.i ? 'italic ' : ''}${f.b ? 'bold ' : ''}${(f.sz * 4) / 3}px "${f.name}", Calibri, "Segoe UI", Arial, "IBM Plex Sans Arabic", "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif`;
}

const hasRtl = (text) => /[֐-ࣿ]/.test(text);

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.split(/(\s+)/)) {
      if (!word) continue;
      const attempt = line + word;
      if (ctx.measureText(attempt).width <= maxWidth || !line.trim()) {
        line = attempt;
        // a single word wider than the cell is broken by letters
        while (ctx.measureText(line).width > maxWidth && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else {
        lines.push(line.trimEnd());
        line = word.trimStart();
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/* ------------------------------------------------------------ measuring -- */

/** Fills in row heights that Excel works out by itself, then the cumulative positions. */
export function measureSheet(sheet) {
  if (sheet.colX) return sheet;
  const mergeMaster = new Map();
  const slaves = new Set();
  for (const m of sheet.merges) {
    mergeMaster.set(`${m.r1},${m.c1}`, m);
    for (let r = m.r1; r <= m.r2; r++) for (let c = m.c1; c <= m.c2; c++) if (r !== m.r1 || c !== m.c1) slaves.add(`${r},${c}`);
  }
  sheet.mergeMaster = mergeMaster;
  sheet.slaves = slaves;

  sheet.heights = sheet.rowH.map((h, r) => {
    if (h !== null) return h;
    let height = sheet.defaultRowH;
    sheet.rows[r].forEach((cell, c) => {
      if (!cell || !cell.t || slaves.has(`${r},${c}`) || mergeMaster.has(`${r},${c}`)) return;
      const lineHeight = cell.f.sz * 1.36 * (4 / 3);
      if (cell.rot && !cell.wrap) {
        probe.font = fontString(cell.f);
        const along = cell.rot === 255 ? [...cell.t].length * lineHeight * 0.8 : probe.measureText(cell.t).width;
        const angle = cell.rot === 255 ? Math.PI / 2 : ((cell.rot > 90 ? cell.rot - 90 : cell.rot) * Math.PI) / 180;
        height = Math.max(height, Math.ceil(along * Math.sin(angle) + lineHeight * Math.cos(angle) + 6));
        return;
      }
      let lines = 1;
      if (cell.wrap) {
        probe.font = fontString(cell.f);
        lines = wrapText(probe, cell.t, sheet.colW[c] - 2 * PAD - cell.indent * 9).length;
      }
      height = Math.max(height, lines * lineHeight + (lines > 1 ? 4 : 0));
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

function planFor(sheet, orientation, opts) {
  const [pw, ph] = PAPER[opts.paper];
  let [W, H] = [mm(pw), mm(ph)];
  if (orientation === 'landscape') [W, H] = [H, W];
  const margin = mm(opts.margin);
  const areaW = W - 2 * margin;
  const areaH = H - 2 * margin;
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
        sheet, r0, r1, c0, c1, withHeader, header, scale, W, H,
        ox: margin + (opts.center ? Math.max(0, (areaW - contentW) / 2) : 0),
        oy: margin + (opts.center && total === 1 ? Math.max(0, (areaH - contentH) / 2) : 0),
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
  if (cell.h === 'left') return 'left';
  if (cell.h === 'right') return 'right';
  if (cell.h === 'center' || cell.h === 'centerContinuous') return 'center';
  if (cell.num) return 'right';
  return rtl || hasRtl(cell.t) && cell.h === 'general' && rtl ? 'right' : 'left';
}

function strokeEdge(ctx, edge, x1, y1, x2, y2) {
  if (edge.dbl) {
    // two thin lines either side of the edge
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

function drawBlock(ctx, page, rowFrom, rowTo, yOffset, opts, withImages = false) {
  const { sheet } = page;
  const rtl = sheet.rtl;
  const { c0, c1, spanW } = page;
  const fx = (x, w) => (rtl ? spanW - (x - sheet.colX[c0]) - w : x - sheet.colX[c0]);
  const fy = (y) => y - sheet.rowY[rowFrom] + yOffset;
  const blockH = sheet.rowY[rowTo] - sheet.rowY[rowFrom];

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
  // merged areas whose top-left cell lies outside this block still have to be drawn
  const merged = [];
  for (const m of sheet.merges) {
    if (m.r2 < rowFrom || m.r1 >= rowTo || m.c2 < c0 || m.c1 >= c1) continue;
    const cell = sheet.rows[m.r1][m.c1];
    merged.push({ m, cell, x: sheet.colX[m.c1], y: sheet.rowY[m.r1], w: sheet.colX[m.c2 + 1] - sheet.colX[m.c1], h: sheet.rowY[m.r2 + 1] - sheet.rowY[m.r1] });
  }
  const plain = rects.filter((q) => !sheet.slaves.has(`${q.r},${q.c}`) && !sheet.mergeMaster.has(`${q.r},${q.c}`));

  // 1. fills
  for (const q of [...plain, ...merged]) {
    const cell = q.cell;
    if (!cell || !cell.fill) continue;
    ctx.fillStyle = cell.fill;
    ctx.fillRect(fx(q.x, q.w), fy(q.y), q.w, q.h);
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
    // white out merged areas so lines do not run through them
    for (const q of merged) {
      ctx.fillStyle = q.cell?.fill || '#ffffff';
      ctx.fillRect(fx(q.x, q.w) + 1, fy(q.y) + 1, q.w - 2, q.h - 2);
    }
  }

  // 3. text
  const emptyAt = (r, c) => c >= 0 && c < sheet.nC && (!sheet.rows[r][c]?.t && !sheet.slaves.has(`${r},${c}`) && !sheet.mergeMaster.has(`${r},${c}`));
  for (const q of [...plain, ...merged]) {
    const cell = q.cell;
    if (!cell || !cell.t) continue;
    const isMerge = !!q.m;
    const align = alignment(cell, rtl);
    let left = fx(q.x, q.w);
    let right = left + q.w;
    if (!cell.wrap && !isMerge) {
      // text runs into empty neighbours, as in Excel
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
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(left, 0), top, right - left, q.h);
    ctx.clip();
    ctx.font = fontString(cell.f);
    ctx.fillStyle = cell.f.color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    const inner = q.w - 2 * PAD - cell.indent * 9;
    if (cell.rot && !cell.wrap) {
      drawRotated(ctx, cell, fx(q.x, q.w), top, q.w, q.h);
      ctx.restore();
      continue;
    }
    if (cell.runs && !cell.wrap && !hasRtl(cell.t)) {
      // rich text: each piece keeps its own font and colour
      const pieces = cell.runs.map((run) => {
        ctx.font = fontString(run.f);
        return { run, width: ctx.measureText(run.t.replace(/[\r\n]+/g, ' ')).width };
      });
      const total = pieces.reduce((sum, p) => sum + p.width, 0);
      const own = fx(q.x, q.w);
      let x = align === 'left' ? own + PAD + cell.indent * 9 : align === 'right' ? own + q.w - PAD - cell.indent * 9 - total : own + (q.w - total) / 2;
      const size = Math.max(...cell.runs.map((run) => run.f.sz));
      const lineHeight = size * 1.3 * (4 / 3);
      const y = cell.v === 'top' ? top + 2 : cell.v === 'center' ? top + (q.h - lineHeight) / 2 : top + q.h - lineHeight - 2;
      for (const { run, width } of pieces) {
        ctx.font = fontString(run.f);
        ctx.fillStyle = run.f.color;
        ctx.fillText(run.t.replace(/[\r\n]+/g, ' '), x, y + lineHeight * 0.78);
        if (run.f.u || run.f.s) ctx.fillRect(x, run.f.s ? y + lineHeight * 0.78 - run.f.sz * 0.45 : y + lineHeight * 0.78 + 1.5, width, 1);
        x += width;
      }
      ctx.restore();
      continue;
    }
    if (cell.shrink && !cell.wrap) {
      const natural = ctx.measureText(cell.t).width;
      if (natural > inner && natural > 0) ctx.font = fontString({ ...cell.f, sz: cell.f.sz * (inner / natural) });
    }
    const lines = cell.wrap ? wrapText(ctx, cell.t, inner) : [cell.t.replace(/\r?\n/g, ' ')];
    const lineHeight = cell.f.sz * 1.3 * (4 / 3);
    const blockHeight = lines.length * lineHeight;
    let y = cell.v === 'top' ? top + 2 : cell.v === 'center' ? top + (q.h - blockHeight) / 2 : top + q.h - blockHeight - 2;
    const own = fx(q.x, q.w);
    for (const line of lines) {
      ctx.direction = hasRtl(line) ? 'rtl' : 'ltr';
      const width = ctx.measureText(line).width;
      const indent = cell.indent * 9;
      let x;
      if (align === 'left') x = own + PAD + indent;
      else if (align === 'right') x = own + q.w - PAD - indent - width;
      else x = own + (q.w - width) / 2;
      const baseline = y + lineHeight * 0.78;
      ctx.fillText(line, x, baseline);
      if (cell.f.u || cell.f.s) {
        ctx.fillRect(x, cell.f.s ? baseline - cell.f.sz * 0.45 : baseline + 1.5, width, 1);
      }
      y += lineHeight;
    }
    ctx.restore();
  }

  // 4. borders (a merged area takes the borders of its top-left cell on its outer edges)
  for (const q of plain) {
    const bd = q.cell?.bd;
    if (!bd) continue;
    const x = fx(q.x, q.w);
    const y = fy(q.y);
    const sides = rtl ? { l: bd.r, r: bd.l } : { l: bd.l, r: bd.r };
    if (bd.t) strokeEdge(ctx, bd.t, x, y, x + q.w, y);
    if (bd.b) strokeEdge(ctx, bd.b, x, y + q.h, x + q.w, y + q.h);
    if (sides.l) strokeEdge(ctx, sides.l, x, y, x, y + q.h);
    if (sides.r) strokeEdge(ctx, sides.r, x + q.w, y, x + q.w, y + q.h);
  }
  for (const q of merged) {
    const edges = [q.cell?.bd];
    for (let r = q.m.r1; r <= q.m.r2; r++) edges.push(sheet.rows[r][q.m.c1]?.bd, sheet.rows[r][q.m.c2]?.bd);
    const pick = (side) => edges.map((e) => e && e[side]).find(Boolean);
    const x = fx(q.x, q.w);
    const y = fy(q.y);
    const t = pick('t');
    const b = pick('b');
    const l = rtl ? pick('r') : pick('l');
    const r = rtl ? pick('l') : pick('r');
    if (t) strokeEdge(ctx, t, x, y, x + q.w, y);
    if (b) strokeEdge(ctx, b, x, y + q.h, x + q.w, y + q.h);
    if (l) strokeEdge(ctx, l, x, y, x, y + q.h);
    if (r) strokeEdge(ctx, r, x + q.w, y, x + q.w, y + q.h);
  }

  // 5. pictures placed on the sheet
  if (withImages) {
    for (const img of sheet.images || []) {
      const x0 = sheet.colX[Math.min(img.tl.col, sheet.nC)] + img.tl.dx;
      const y0 = sheet.rowY[Math.min(img.tl.row, sheet.nR)] + img.tl.dy;
      const w = img.br ? sheet.colX[Math.min(img.br.col, sheet.nC)] + img.br.dx - x0 : img.w;
      const h = img.br ? sheet.rowY[Math.min(img.br.row, sheet.nR)] + img.br.dy - y0 : img.h;
      if (w <= 0 || h <= 0) continue;
      ctx.drawImage(img.bitmap, fx(x0, w), fy(y0), w, h);
    }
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
  ctx.save();
  ctx.translate(page.ox * k, page.oy * k);
  ctx.scale(page.scale * k, page.scale * k);
  const { sheet } = page;
  let offset = 0;
  if (page.withHeader) {
    drawBlock(ctx, page, sheet.hFrom, sheet.hTo + 1, 0, opts);
    offset = page.header;
  }
  drawBlock(ctx, page, page.r0, page.r1, offset, opts, true);
  ctx.restore();
}
