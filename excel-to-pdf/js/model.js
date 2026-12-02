import { symbolText, isSymbolFont, SYMBOL_FONT } from './symbol-fonts.js';
/**
 * Reads a workbook (.xlsx or .csv) into a plain "sheet model" that the renderer can draw:
 * column widths, row heights, merged ranges, shapes/pictures and, per cell, the text as Excel would show it plus its style.
 */

const DEFAULT_THEME = ['FFFFFF', '000000', 'E7E6E6', '44546A', '4472C4', 'ED7D31', 'A5A5A5', 'FFC000', '5B9BD5', '70AD47', '0563C1', '954F72'];
let THEME = [...DEFAULT_THEME];
const THEME_INDEX = { lt1: 0, dk1: 1, bg1: 0, tx1: 1, lt2: 2, dk2: 3, bg2: 2, tx2: 3, accent1: 4, accent2: 5, accent3: 6, accent4: 7, accent5: 8, accent6: 9, hlink: 10, folHlink: 11 };
const INDEXED = '000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 800000 008000 000080 808000 800080 008080 C0C0C0 808080 9999FF 993366 FFFFCC CCFFFF 660066 FF8080 0066CC CCCCFF 000080 FF00FF FFFF00 00FFFF 800080 800000 008080 0000FF 00CCFF CCFFFF CCFFCC FFFF99 99CCFF FF99CC CC99FF FFCC99 3366FF 33CCCC 99CC00 FFCC00 FF9900 FF6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333 000000 FFFFFF'.split(' ');
const BORDER_WIDTH = { hair: 0.5, thin: 1, dotted: 1, dashed: 1, mediumDashed: 2, dashDot: 1, mediumDashDot: 2, dashDotDot: 1, medium: 2, double: 3, thick: 3 };
const BORDER_DASH = { dotted: [1, 2], dashed: [4, 2], mediumDashed: [4, 2], dashDot: [4, 2, 1, 2], mediumDashDot: [4, 2, 1, 2], dashDotDot: [4, 2, 1, 2, 1, 2] };

/** The workbook's own colour theme (Excel numbers it: light1, dark1, light2, dark2, accents 1-6, links). */
function loadTheme(workbook, zipXml) {
  THEME = [...DEFAULT_THEME];
  const xml = Object.values(workbook._themes || {})[0] || zipXml?.get('xl/theme/theme1.xml');
  if (typeof xml !== 'string') return;
  const pick = (tag, fallback) => {
    const block = new RegExp(`<(?:a:)?${tag}\\b[^>]*>([\\s\\S]*?)</(?:a:)?${tag}>`).exec(xml);
    if (!block) return fallback;
    const hex = /(?:lastClr|val)="([0-9A-Fa-f]{6})"/.exec(block[1]);
    if (hex) return hex[1].toUpperCase();
    if (/val="window"/i.test(block[1])) return 'FFFFFF';
    if (/val="windowText"/i.test(block[1])) return '000000';
    return fallback;
  };
  const order = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
  THEME = order.map((tag, i) => pick(tag, DEFAULT_THEME[i]));
}

/** Excel's tint works on lightness in the HLS colour model. */
function applyTint(hex, tint, lumMod = 1, lumOff = 0) {
  if (!tint && lumMod === 1 && lumOff === 0) return '#' + hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  if (lumMod !== 1 || lumOff !== 0) l = Math.min(1, Math.max(0, l * lumMod + lumOff));
  if (tint) l = Math.min(1, Math.max(0, tint < 0 ? l * (1 + tint) : l * (1 - tint) + tint));
  const hue = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let out;
  if (s === 0) out = [l, l, l];
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    out = [hue(p, q, h + 1 / 3), hue(p, q, h), hue(p, q, h - 1 / 3)];
  }
  return '#' + out.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

function colorOf(color) {
  if (!color) return null;
  if (color.argb) return '#' + color.argb.slice(-6);
  if (color.theme !== undefined) return applyTint(THEME[color.theme] || '000000', color.tint || 0);
  if (color.indexed !== undefined) return '#' + (INDEXED[color.indexed] || '000000');
  return null;
}

/* --------------------------------------------------------------- zip xml -- */

/** Extracts XML and .rels text files from an .xlsx archive using native deflate-raw decompression. */
async function readZipXml(buffer) {
  const map = new Map();
  try {
    if (typeof DecompressionStream === 'undefined') return map;
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return map;
    const count = view.getUint16(eocd + 10, true);
    let cd = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');
    for (let i = 0; i < count && cd + 46 <= bytes.length; i++) {
      if (view.getUint32(cd, true) !== 0x02014b50) break;
      const method = view.getUint16(cd + 10, true);
      const compSize = view.getUint32(cd + 20, true);
      const nameLen = view.getUint16(cd + 28, true);
      const extraLen = view.getUint16(cd + 30, true);
      const commentLen = view.getUint16(cd + 32, true);
      const localOff = view.getUint32(cd + 42, true);
      const name = decoder.decode(bytes.subarray(cd + 46, cd + 46 + nameLen));
      cd += 46 + nameLen + extraLen + commentLen;
      const isMedia = /^xl\/media\/.+\.(png|jpe?g|gif|bmp)$/i.test(name);
      if (!isMedia && !/\.(xml|rels|vml)$/i.test(name)) continue;
      if (localOff + 30 > bytes.length || view.getUint32(localOff, true) !== 0x04034b50) continue;
      const lName = view.getUint16(localOff + 26, true);
      const lExtra = view.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lName + lExtra;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (isMedia) {
        if (method === 0) map.set(name, slice.slice());
        else if (method === 8) {
          const ds = new DecompressionStream('deflate-raw');
          const writer = ds.writable.getWriter();
          writer.write(slice);
          writer.close();
          map.set(name, new Uint8Array(await new Response(ds.readable).arrayBuffer()));
        }
      } else if (method === 0) {
        map.set(name, decoder.decode(slice));
      } else if (method === 8) {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(slice);
        writer.close();
        const text = await new Response(ds.readable).text();
        map.set(name, text);
      }
    }
  } catch {
    // if raw zip inspection fails, ExcelJS model still works on its own
  }
  return map;
}

function normalizeZipPath(baseDir, target) {
  if (!target) return '';
  if (target.startsWith('/')) return target.slice(1);
  const parts = (baseDir ? baseDir + '/' + target : target).split('/');
  const out = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return out.join('/');
}

function parseRels(xml) {
  const rels = new Map();
  if (!xml) return rels;
  const re = /<Relationship\b[^>]*?\bId="([^"]+)"[^>]*?\bTarget="([^"]+)"|<Relationship\b[^>]*?\bTarget="([^"]+)"[^>]*?\bId="([^"]+)"/g;
  let m;
  while ((m = re.exec(xml))) rels.set(m[1] || m[4], m[2] || m[3]);
  return rels;
}

/** Recovers exact fractional font sizes (e.g. 10.5pt, 7.5pt) that ExcelJS truncates to integers, plus sheet XML paths. */
function inspectWorkbookXml(zipXml) {
  const info = { xfFontSz: [], siRunSz: [], sheetPaths: new Map() };
  if (!zipXml.size) return info;

  const stylesXml = zipXml.get('xl/styles.xml') || '';
  const fontSz = [];
  const fontsBlock = /<fonts\b[^>]*>([\s\S]*?)<\/fonts>/.exec(stylesXml);
  if (fontsBlock) {
    const fRe = /<font\b[^>]*>([\s\S]*?)<\/font>/g;
    let fm;
    while ((fm = fRe.exec(fontsBlock[1]))) {
      const sz = /<sz\b[^>]*?\bval="([0-9.]+)"/.exec(fm[1]);
      fontSz.push(sz ? parseFloat(sz[1]) : null);
    }
  }
  const xfsBlock = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml);
  if (xfsBlock) {
    const xfRe = /<xf\b([^>]*?)(?:\/>|>[\s\S]*?<\/xf>)/g;
    let xm;
    while ((xm = xfRe.exec(xfsBlock[1]))) {
      const fid = /\bfontId="(\d+)"/.exec(xm[1]);
      info.xfFontSz.push(fid ? fontSz[+fid[1]] ?? null : null);
    }
  }

  const ssXml = zipXml.get('xl/sharedStrings.xml') || '';
  if (ssXml) {
    const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
    let sm;
    while ((sm = siRe.exec(ssXml))) {
      const rSizes = [];
      const rRe = /<r\b[^>]*>([\s\S]*?)<\/r>/g;
      let rm;
      while ((rm = rRe.exec(sm[1]))) {
        const rPr = /<rPr\b[^>]*>([\s\S]*?)<\/rPr>/.exec(rm[1]);
        const sz = rPr && /<sz\b[^>]*?\bval="([0-9.]+)"/.exec(rPr[1]);
        rSizes.push(sz ? parseFloat(sz[1]) : null);
      }
      info.siRunSz.push(rSizes.length ? rSizes : null);
    }
  }

  const wbXml = zipXml.get('xl/workbook.xml') || '';
  const wbRels = parseRels(zipXml.get('xl/_rels/workbook.xml.rels'));
  const shRe = /<sheet\b([^>]*?)\/?>/g;
  let shm;
  while ((shm = shRe.exec(wbXml))) {
    const nameMatch = /\bname="([^"]+)"/.exec(shm[1]);
    const ridMatch = /\br:id="([^"]+)"/.exec(shm[1]);
    if (nameMatch && ridMatch && wbRels.has(ridMatch[1])) {
      const decodedName = nameMatch[1]
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
      info.sheetPaths.set(decodedName, normalizeZipPath('xl', wbRels.get(ridMatch[1])));
    }
  }
  return info;
}

function parseSheetCellSizes(sheetXml, xmlInfo) {
  const cellSizes = new Map();
  if (!sheetXml) return cellSizes;
  const cRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let cm;
  while ((cm = cRe.exec(sheetXml))) {
    const attrs = cm[1];
    const body = cm[2] || '';
    const ref = /\br="([A-Z]+\d+)"/.exec(attrs);
    if (!ref) continue;
    const sAttr = /\bs="(\d+)"/.exec(attrs);
    const tAttr = /\bt="([^"]+)"/.exec(attrs);
    const xfSz = sAttr ? xmlInfo.xfFontSz[+sAttr[1]] ?? null : null;
    let runSz = null;
    if (tAttr && tAttr[1] === 's') {
      const vMatch = /<v>(\d+)<\/v>/.exec(body);
      if (vMatch) runSz = xmlInfo.siRunSz[+vMatch[1]] || null;
    }
    if ((xfSz && xfSz % 1 !== 0) || (runSz && runSz.some((z) => z && z % 1 !== 0))) {
      cellSizes.set(ref[1], { xfSz, runSz });
    }
  }
  return cellSizes;
}

/* ------------------------------------------------------------- drawings -- */

function childByLocal(el, local) {
  if (!el) return null;
  for (const ch of el.children) if (ch.localName === local) return ch;
  return null;
}

function childrenByLocal(el, local) {
  const out = [];
  if (!el) return out;
  for (const ch of el.children) if (ch.localName === local) out.push(ch);
  return out;
}

function drawingColor(solidFillEl) {
  if (!solidFillEl) return null;
  let hex = null;
  let colorEl = null;
  const srgb = childByLocal(solidFillEl, 'srgbClr');
  const scheme = childByLocal(solidFillEl, 'schemeClr');
  const sys = childByLocal(solidFillEl, 'sysClr');
  if (srgb) {
    hex = (srgb.getAttribute('val') || '').toUpperCase();
    colorEl = srgb;
  } else if (scheme) {
    const idx = THEME_INDEX[scheme.getAttribute('val')];
    hex = THEME[idx ?? 1] || '000000';
    colorEl = scheme;
  } else if (sys) {
    hex = (sys.getAttribute('lastClr') || (/window$/i.test(sys.getAttribute('val') || '') ? 'FFFFFF' : '000000')).toUpperCase();
    colorEl = sys;
  }
  if (!hex || hex.length !== 6) return null;
  const lumModEl = childByLocal(colorEl, 'lumMod');
  const lumOffEl = childByLocal(colorEl, 'lumOff');
  const tintEl = childByLocal(colorEl, 'tint');
  const shadeEl = childByLocal(colorEl, 'shade');
  const alphaEl = childByLocal(colorEl, 'alpha');
  const lumMod = lumModEl ? +lumModEl.getAttribute('val') / 100000 : 1;
  const lumOff = lumOffEl ? +lumOffEl.getAttribute('val') / 100000 : 0;
  let tint = 0;
  if (tintEl) tint = +tintEl.getAttribute('val') / 100000;
  else if (shadeEl) tint = -(1 - +shadeEl.getAttribute('val') / 100000);
  const resolved = applyTint(hex, tint, lumMod, lumOff);
  if (alphaEl) {
    const a = Math.min(1, Math.max(0, +alphaEl.getAttribute('val') / 100000));
    if (a < 1) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(resolved.slice(i, i + 2), 16));
      return `rgba(${r},${g},${b},${+a.toFixed(3)})`;
    }
  }
  return resolved;
}

/** A run written in a symbol font (Wingdings and the like), turned into Unicode pictures. */
function symbolRun(run) {
  if (!run.f || !isSymbolFont(run.f.name)) return run;
  return { ...run, t: symbolText(run.t, run.f.name), f: { ...run.f, name: SYMBOL_FONT } };
}

function parseDrawingText(txBody) {
  if (!txBody) return null;
  const EMU = 9525;
  const bodyPr = childByLocal(txBody, 'bodyPr');
  const numAttr = (el, name, def) => (el && el.hasAttribute(name) ? +el.getAttribute(name) : def);
  const insets = {
    l: numAttr(bodyPr, 'lIns', 91440) / EMU,
    r: numAttr(bodyPr, 'rIns', 91440) / EMU,
    t: numAttr(bodyPr, 'tIns', 45720) / EMU,
    b: numAttr(bodyPr, 'bIns', 45720) / EMU,
  };
  const anchor = bodyPr?.getAttribute('anchor') || 't';
  const v = anchor === 'ctr' ? 'middle' : anchor === 'b' ? 'bottom' : 'top';
  const paras = [];
  for (const p of childrenByLocal(txBody, 'p')) {
    const pPr = childByLocal(p, 'pPr');
    const algn = pPr?.getAttribute('algn') || 'l';
    const h = algn === 'ctr' ? 'center' : algn === 'r' ? 'right' : 'left';
    const defRPr = childByLocal(pPr, 'defRPr');
    const rawRuns = [];
    for (const ch of p.children) {
      if (ch.localName === 'r') {
        const rPr = childByLocal(ch, 'rPr') || defRPr;
        const tEl = childByLocal(ch, 't');
        const text = tEl ? tEl.textContent || '' : '';
        if (!text) continue;
        const latin = childByLocal(rPr, 'latin') || childByLocal(rPr, 'cs');
        const szAttr = rPr?.getAttribute('sz');
        const f = {
          name: latin?.getAttribute('typeface') || 'Calibri',
          sz: szAttr ? +szAttr / 100 : 10,
          b: rPr?.getAttribute('b') === '1' || rPr?.getAttribute('b') === 'true',
          i: rPr?.getAttribute('i') === '1' || rPr?.getAttribute('i') === 'true',
          u: !!rPr?.getAttribute('u') && rPr.getAttribute('u') !== 'none',
          s: !!rPr?.getAttribute('strike') && rPr.getAttribute('strike') !== 'noStrike',
          color: drawingColor(childByLocal(rPr, 'solidFill')) || '#000000',
        };
        const run = symbolRun({ t: text, f });
        const prev = rawRuns[rawRuns.length - 1];
        if (prev && prev.f.name === run.f.name && prev.f.sz === run.f.sz && prev.f.b === run.f.b && prev.f.i === run.f.i && prev.f.color === run.f.color) {
          prev.t += run.t;
        } else {
          rawRuns.push(run);
        }
      } else if (ch.localName === 'br') {
        paras.push({ h, runs: rawRuns.splice(0) });
      }
    }
    if (rawRuns.length) paras.push({ h, runs: rawRuns });
  }
  return paras.length ? { insets, v, paras } : null;
}

function parseShapeNode(sp, mapRect) {
  const EMU = 9525;
  const spPr = childByLocal(sp, 'spPr');
  if (!spPr) return null;
  const xfrm = childByLocal(spPr, 'xfrm');
  const off = childByLocal(xfrm, 'off');
  const ext = childByLocal(xfrm, 'ext');
  const box = off && ext ? mapRect(+off.getAttribute('x') || 0, +off.getAttribute('y') || 0, +ext.getAttribute('cx') || 0, +ext.getAttribute('cy') || 0) : mapRect(0, 0, 1, 1, true);
  const flipH = xfrm?.getAttribute('flipH') === '1';
  const flipV = xfrm?.getAttribute('flipV') === '1';

  const noFill = childByLocal(spPr, 'noFill');
  const fill = noFill ? null : drawingColor(childByLocal(spPr, 'solidFill'));
  const ln = childByLocal(spPr, 'ln');
  const lnNoFill = childByLocal(ln, 'noFill');
  const strokeColor = ln && !lnNoFill ? drawingColor(childByLocal(ln, 'solidFill')) : null;
  const strokeWidth = ln ? Math.max(0.75, (+ln.getAttribute('w') || EMU) / EMU) : 1;

  let paths = null;
  let prst = null;
  const custGeom = childByLocal(spPr, 'custGeom');
  const prstGeom = childByLocal(spPr, 'prstGeom');
  if (custGeom) {
    const pathLst = childByLocal(custGeom, 'pathLst');
    paths = [];
    for (const p of childrenByLocal(pathLst, 'path')) {
      const pw = +p.getAttribute('w') || 1;
      const ph = +p.getAttribute('h') || 1;
      const cmds = [];
      for (const cmd of p.children) {
        const pts = childrenByLocal(cmd, 'pt').map((pt) => [(+pt.getAttribute('x') || 0) / pw, (+pt.getAttribute('y') || 0) / ph]);
        if (cmd.localName === 'moveTo' && pts[0]) cmds.push(['M', ...pts[0]]);
        else if (cmd.localName === 'lnTo' && pts[0]) cmds.push(['L', ...pts[0]]);
        else if (cmd.localName === 'cubicBezTo' && pts.length >= 3) cmds.push(['C', ...pts[0], ...pts[1], ...pts[2]]);
        else if (cmd.localName === 'quadBezTo' && pts.length >= 2) cmds.push(['Q', ...pts[0], ...pts[1]]);
        else if (cmd.localName === 'close') cmds.push(['Z']);
      }
      if (cmds.length) paths.push(cmds);
    }
  } else if (prstGeom) {
    prst = prstGeom.getAttribute('prst') || 'rect';
  }

  const text = parseDrawingText(childByLocal(sp, 'txBody'));
  if (!fill && !strokeColor && !text) return null;
  return { ...box, flipH, flipV, fill, stroke: strokeColor ? { color: strokeColor, w: strokeWidth } : null, paths, prst, text };
}

function collectShapes(container, mapRect, out) {
  for (const ch of container.children) {
    if (ch.localName === 'sp') {
      const item = parseShapeNode(ch, mapRect);
      if (item) out.push(item);
    } else if (ch.localName === 'grpSp') {
      const grpSpPr = childByLocal(ch, 'grpSpPr');
      const xfrm = childByLocal(grpSpPr, 'xfrm');
      const off = childByLocal(xfrm, 'off');
      const ext = childByLocal(xfrm, 'ext');
      const chOff = childByLocal(xfrm, 'chOff');
      const chExt = childByLocal(xfrm, 'chExt');
      if (!off || !ext || !chOff || !chExt) continue;
      const parentBox = mapRect(+off.getAttribute('x') || 0, +off.getAttribute('y') || 0, +ext.getAttribute('cx') || 0, +ext.getAttribute('cy') || 0);
      const cox = +chOff.getAttribute('x') || 0;
      const coy = +chOff.getAttribute('y') || 0;
      const cwx = +chExt.getAttribute('cx') || 1;
      const cwy = +chExt.getAttribute('cy') || 1;
      const subMap = (x, y, w, h, full) => {
        if (full) return parentBox;
        return {
          rx: parentBox.rx + ((x - cox) / cwx) * parentBox.rw,
          ry: parentBox.ry + ((y - coy) / cwy) * parentBox.rh,
          rw: (w / cwx) * parentBox.rw,
          rh: (h / cwy) * parentBox.rh,
        };
      };
      collectShapes(ch, subMap, out);
    }
  }
}

function parseSheetShapes(drawingXml, sheet) {
  if (!drawingXml || typeof DOMParser === 'undefined') return [];
  const EMU = 9525;
  const doc = new DOMParser().parseFromString(drawingXml, 'application/xml');
  const root = doc.documentElement;
  if (!root) return [];
  const anchors = [];
  const parsePt = (el) => ({
    col: (+(childByLocal(el, 'col')?.textContent || 0)) - sheet.offC,
    dx: (+(childByLocal(el, 'colOff')?.textContent || 0)) / EMU,
    row: (+(childByLocal(el, 'row')?.textContent || 0)) - sheet.offR,
    dy: (+(childByLocal(el, 'rowOff')?.textContent || 0)) / EMU,
  });

  for (const anc of root.children) {
    const kind = anc.localName;
    if (kind !== 'oneCellAnchor' && kind !== 'twoCellAnchor' && kind !== 'absoluteAnchor') continue;
    let anchorInfo = null;
    let baseW = 0;
    let baseH = 0;
    if (kind === 'oneCellAnchor') {
      const from = childByLocal(anc, 'from');
      const ext = childByLocal(anc, 'ext');
      if (!from || !ext) continue;
      baseW = (+ext.getAttribute('cx') || 0);
      baseH = (+ext.getAttribute('cy') || 0);
      anchorInfo = { kind: 'one', tl: parsePt(from), w: baseW / EMU, h: baseH / EMU };
    } else if (kind === 'twoCellAnchor') {
      const from = childByLocal(anc, 'from');
      const to = childByLocal(anc, 'to');
      if (!from || !to) continue;
      anchorInfo = { kind: 'two', tl: parsePt(from), br: parsePt(to) };
    } else if (kind === 'absoluteAnchor') {
      const pos = childByLocal(anc, 'pos');
      const ext = childByLocal(anc, 'ext');
      if (!pos || !ext) continue;
      baseW = (+ext.getAttribute('cx') || 0);
      baseH = (+ext.getAttribute('cy') || 0);
      anchorInfo = { kind: 'abs', x: (+pos.getAttribute('x') || 0) / EMU, y: (+pos.getAttribute('y') || 0) / EMU, w: baseW / EMU, h: baseH / EMU };
    }
    const items = [];
    let anchorSpBox = null;
    const topMap = (x, y, w, h, full) => {
      if (full || (!baseW && !baseH)) return { rx: 0, ry: 0, rw: 1, rh: 1 };
      if (!anchorSpBox) anchorSpBox = { x, y, w: w || baseW, h: h || baseH };
      return { rx: 0, ry: 0, rw: 1, rh: 1 };
    };
    for (const ch of anc.children) {
      if (ch.localName === 'sp') {
        const item = parseShapeNode(ch, topMap);
        if (item) items.push(item);
      } else if (ch.localName === 'grpSp') {
        const grpSpPr = childByLocal(ch, 'grpSpPr');
        const xfrm = childByLocal(grpSpPr, 'xfrm');
        const chOff = childByLocal(xfrm, 'chOff');
        const chExt = childByLocal(xfrm, 'chExt');
        const cox = +(chOff?.getAttribute('x') || 0);
        const coy = +(chOff?.getAttribute('y') || 0);
        const cwx = +(chExt?.getAttribute('cx') || baseW || 1);
        const cwy = +(chExt?.getAttribute('cy') || baseH || 1);
        collectShapes(ch, (x, y, w, h, full) => (full ? { rx: 0, ry: 0, rw: 1, rh: 1 } : { rx: (x - cox) / cwx, ry: (y - coy) / cwy, rw: w / cwx, rh: h / cwy }), items);
      }
    }
    if (items.length) anchors.push({ ...anchorInfo, items });
  }
  return anchors;
}

/* ------------------------------------------------------------ number formats -- */

const generalNumber = (v) => String(Number(v.toPrecision(11)));

/* Languages of Windows locale ids (the low 10 bits), for month and day names. */
const LCID_LANG = { 0x01: 'ar', 0x04: 'zh', 0x05: 'cs', 0x06: 'da', 0x07: 'de', 0x08: 'el', 0x09: 'en', 0x0a: 'es', 0x0b: 'fi', 0x0c: 'fr', 0x0d: 'he', 0x0e: 'hu', 0x10: 'it', 0x11: 'ja', 0x12: 'ko', 0x13: 'nl', 0x14: 'nb', 0x15: 'pl', 0x16: 'pt', 0x19: 'ru', 0x1d: 'sv', 0x1e: 'th', 0x1f: 'tr', 0x20: 'ur', 0x21: 'id', 0x22: 'uk', 0x29: 'fa', 0x2a: 'vi', 0x39: 'hi', 0x3e: 'ms', 0x45: 'bn', 0x64: 'fil' };

/**
 * What a format's locale tag asks for: [$-409] (Windows locale id, with the calendar in the second byte and
 * the digits in the top byte) or [$-en-US]. Without a tag, names are English, as the file itself stores no
 * language; the computer the file was made on does not matter.
 */
function formatLocale(code) {
  const loc = { lang: 'en', calendar: 'gregory' };
  const hex = /\[\$[^\]-]*-([0-9A-Fa-f]{3,8})\]/.exec(code);
  const named = /\[\$[^\]-]*-([a-zA-Z]{2,3})(?:-[A-Za-z]{2,4})?\]/.exec(code);
  if (hex) {
    const value = parseInt(hex[1], 16);
    loc.lang = LCID_LANG[value & 0x3ff] || 'en';
    const calendar = (value >>> 16) & 0xff;
    if (calendar === 6 || calendar === 0x17) loc.calendar = 'islamic-umalqura';
  } else if (named) loc.lang = named[1].toLowerCase();
  if (/^\s*B2/i.test(code.replace(/\[[^\]]*\]/g, ''))) loc.calendar = 'islamic-umalqura';
  return loc;
}

function monthDayNames(kind, style, date, loc) {
  const locale = `${loc.lang}-u-ca-${loc.calendar}-nu-latn`;
  try {
    return new Intl.DateTimeFormat(locale, { [kind === 'month' ? 'month' : 'weekday']: style, timeZone: 'UTC' }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en', { [kind === 'month' ? 'month' : 'weekday']: style, timeZone: 'UTC' }).format(date);
  }
}

/** Year, month and day in the format's calendar (Gregorian, or Hijri for B2 / calendar 6 formats). */
function calendarParts(date, loc) {
  if (loc.calendar === 'gregory') return { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() };
  const parts = new Intl.DateTimeFormat(`en-u-ca-${loc.calendar}-nu-latn`, { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).formatToParts(date);
  const get = (type) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
  return { y: get('year'), m: get('month'), d: get('day') };
}

function formatDate(date, format, loc = formatLocale(format)) {
  const cal = calendarParts(date, loc);
  const tokens = format.replace(/^\s*B[12]/i, '').match(/"[^"]*"|\\.|\[[^\]]*\]|yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|am\/pm|A\/P|./gi) || [];
  const twelve = tokens.some((t) => /^(am\/pm|a\/p)$/i.test(t));
  const isTime = (t) => /^(h|hh|s|ss)$/i.test(t);
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  return tokens
    .map((token, i) => {
      const t = token.toLowerCase();
      if (token[0] === '"') return token.slice(1, -1);
      if (token[0] === '\\') return token.slice(1);
      if (token[0] === '[') return '';
      if (t === 'yyyy' || t === 'yyy') return pad(cal.y, 4);
      if (t === 'yy' || t === 'y') return pad(cal.y % 100);
      if (t === 'e') return String(cal.y);
      if (t === 'm' || t === 'mm') {
        const before = tokens.slice(0, i).reverse().find((x) => x !== ':' && x !== ' ');
        const after = tokens.slice(i + 1).find((x) => x !== ':' && x !== ' ');
        if ((before && /^(h|hh)$/i.test(before)) || (after && /^(s|ss)$/i.test(after) && tokens[i + 1] === ':')) {
          return t === 'mm' ? pad(date.getUTCMinutes()) : String(date.getUTCMinutes());
        }
        return t === 'mm' ? pad(cal.m) : String(cal.m);
      }
      if (t === 'mmm') return monthDayNames('month', 'short', date, loc);
      if (t === 'mmmm') return monthDayNames('month', 'long', date, loc);
      if (t === 'mmmmm') return monthDayNames('month', 'narrow', date, loc);
      if (t === 'd') return String(cal.d);
      if (t === 'dd') return pad(cal.d);
      if (t === 'ddd') return monthDayNames('weekday', 'short', date, loc);
      if (t === 'dddd') return monthDayNames('weekday', 'long', date, loc);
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
  let code = format && format !== 'General' ? format : '';
  // the library names Excel's built-in short date (format 14) "mm-dd-yy"; Excel shows it as m/d/yyyy
  if (code === 'mm-dd-yy') code = 'm/d/yyyy';
  if (value instanceof Date) {
    if (!code) return formatDate(value, 'm/d/yyyy');
    value = value.getTime() / 86400000 + 25569; // a date is a number to Excel: go through the format's sections
  }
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
  if (isDateFormat(section)) return formatDate(serialToDate(value), section, formatLocale(sections[0]));
  return formatNumberPattern(number, section, implicitMinus);
}

function rawCellValue(cell) {
  let value = cell.value;
  if (value && typeof value === 'object' && !(value instanceof Date) && 'result' in value) value = value.result;
  return value;
}

function displayText(cell) {
  const value = rawCellValue(cell);
  if (value === null || value === undefined) return { text: '', num: false, raw: null };
  if (value instanceof Date) return { text: formatValue(value, cell.numFmt), num: true, raw: value.getTime() / 86400000 + 25569 };
  if (typeof value === 'number') return { text: formatValue(value, cell.numFmt), num: true, raw: value };
  if (typeof value === 'boolean') return { text: value ? 'TRUE' : 'FALSE', num: false, raw: value };
  if (typeof value === 'object') {
    if (value.richText) return { text: value.richText.map((r) => r.text).join(''), num: false, runs: value.richText, raw: null };
    if (value.text !== undefined) {
      if (value.text && typeof value.text === 'object' && value.text.richText) {
        return { text: value.text.richText.map((r) => r.text).join(''), num: false, runs: value.text.richText, raw: null };
      }
      return { text: String(value.text), num: false, raw: null };
    }
    if (value.error) return { text: value.error, num: false, raw: null };
    return { text: '', num: false, raw: null };
  }
  return { text: String(value), num: false, raw: value };
}

/* --------------------------------------------------------------- styles -- */

function edgeOf(b) {
  if (!b || !b.style) return null;
  return { w: BORDER_WIDTH[b.style] || 1, dash: BORDER_DASH[b.style] || null, dbl: b.style === 'double', color: colorOf(b.color) || '#000000' };
}

function fillColorOf(fill) {
  if (!fill) return null;
  if (fill.type === 'pattern' && fill.pattern !== 'none') return colorOf(fill.fgColor) || colorOf(fill.bgColor);
  if (fill.type === 'gradient' && fill.stops?.length) return colorOf(fill.stops[0].color);
  return null;
}

/**
 * Digits a number format asks for itself: a locale tag such as [$-2000401] carries the numeral system in its
 * top byte (02 Arabic-Indic, 03 Eastern Arabic-Indic). Without one the file's digits are plain 0-9.
 */
function numeralOf(format) {
  const tag = /\[\$[^\]-]*-([0-9A-Fa-f]{7,8})\]/.exec(String(format || ''));
  if (!tag) return null;
  const system = (parseInt(tag[1], 16) >>> 24) & 0xff;
  return system === 2 ? 'arab' : system === 3 ? 'arabext' : null;
}

function styleOf(cell, exactSz) {
  const font = cell.font || {};
  const align = cell.alignment || {};
  const border = cell.border || {};
  return {
    f: {
      name: font.name || 'Calibri',
      sz: exactSz || font.size || 11,
      b: !!font.bold,
      i: !!font.italic,
      u: !!font.underline,
      s: !!font.strike,
      vert: font.vertAlign || null,
      color: colorOf(font.color) || '#000000',
    },
    fill: fillColorOf(cell.fill),
    h: align.horizontal || 'general',
    v: align.vertical || 'bottom',
    wrap: !!align.wrapText,
    shrink: !!align.shrinkToFit,
    rot: align.textRotation === 'vertical' ? 255 : Number(align.textRotation) || 0,
    indent: align.indent || 0,
    rtlOrder: align.readingOrder === 'rtl' || align.readingOrder === 2,
    numeral: numeralOf(cell.numFmt),
    bd: { t: edgeOf(border.top), r: edgeOf(border.right), b: edgeOf(border.bottom), l: edgeOf(border.left) },
  };
}

/** The font of one piece of a rich-text cell; properties omitted by the run inherit from the cell's own font. */
function runFont(base, font, exactRunSz) {
  if (!font) return exactRunSz ? { ...base, sz: exactRunSz } : base;
  return {
    name: font.name || base.name,
    sz: exactRunSz || font.size || base.sz,
    b: font.bold ?? base.b,
    i: font.italic ?? base.i,
    u: font.underline !== undefined ? !!font.underline : base.u,
    s: font.strike ?? base.s,
    vert: font.vertAlign || base.vert || null,
    color: colorOf(font.color) || base.color,
  };
}

const hasBorder = (s) => s.bd.t || s.bd.r || s.bd.b || s.bd.l;

/* ---------------------------------------------- conditional formatting -- */

function parseCellOrRange(ref) {
  const clean = ref.replace(/\$/g, '');
  if (clean.includes(':')) return parseRange(clean);
  const m = /^([A-Z]+)(\d+)$/.exec(clean);
  if (!m) return null;
  const col = [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const row = +m[2] - 1;
  return { c1: col, r1: row, c2: col, r2: row };
}

const colIndex = (letters) => [...letters.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

/**
 * A small Excel formula evaluator for conditional-formatting rules: numbers, text, TRUE/FALSE, cell and range
 * references (relative ones move with the cell, as in Excel), arithmetic, comparison, & and the functions rules
 * use most. Anything it cannot work out makes the rule not apply, so a rule never colours a cell by mistake.
 */
function tokenizeFormula(src) {
  const tokens = [];
  const re = /\s*(?:("(?:[^"]|"")*")|((?:'[^']+'|[A-Za-z_][\w.]*)!)?(\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?)(?![\w(])|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?%?)|([A-Za-z_][\w.]*)\s*\(|(TRUE|FALSE)\b|(<>|<=|>=|[-+*/^&=<>(),:%]))/iy;
  let m;
  let pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    m = re.exec(src);
    if (!m || m[0].length === 0) {
      if (/^\s*$/.test(src.slice(pos))) break;
      throw new Error('formula');
    }
    pos = re.lastIndex;
    if (m[1] !== undefined) tokens.push({ k: 'str', v: m[1].slice(1, -1).replace(/""/g, '"') });
    else if (m[3] !== undefined) tokens.push({ k: 'ref', v: m[3], sheet: m[2] || null });
    else if (m[4] !== undefined) tokens.push({ k: 'num', v: m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]) });
    else if (m[5] !== undefined) tokens.push({ k: 'fn', v: m[5].toUpperCase().replace(/^_XLFN\./, '') });
    else if (m[6] !== undefined) tokens.push({ k: 'bool', v: m[6].toUpperCase() === 'TRUE' });
    else tokens.push({ k: 'op', v: m[7] });
  }
  return tokens;
}

function parseRef(text, shiftR, shiftC) {
  const one = (part) => {
    const m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/.exec(part);
    return { c: colIndex(m[2]) + (m[1] ? 0 : shiftC), r: +m[4] - 1 + (m[3] ? 0 : shiftR) };
  };
  const [a, b] = text.split(':');
  const p = one(a);
  const q = b ? one(b) : p;
  return { range: true, r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
}

function evaluateFormula(src, ctx) {
  const tokens = tokenizeFormula(String(src).replace(/^=/, ''));
  let i = 0;
  const peek = () => tokens[i];
  const take = () => tokens[i++];
  const isOp = (v) => peek() && peek().k === 'op' && peek().v === v;

  const scalar = (v) => {
    if (v && v.range) return ctx.value(v.r1, v.c1);
    return v;
  };
  const num = (v) => {
    v = scalar(v);
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'number') return v;
    const n = Number(v);
    if (Number.isNaN(n)) throw new Error('value');
    return n;
  };
  const text = (v) => {
    v = scalar(v);
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return String(v);
  };
  const values = (args) => {
    const out = [];
    for (const a of args) {
      if (a && a.range) {
        for (let r = a.r1; r <= a.r2; r++) for (let c = a.c1; c <= a.c2; c++) out.push(ctx.value(r, c));
      } else out.push(a);
    }
    return out;
  };
  const numbers = (args) => values(args).filter((v) => typeof v === 'number');
  const compare = (a, b) => {
    a = scalar(a);
    b = scalar(b);
    if (a === null || a === undefined || a === '') a = typeof b === 'string' ? '' : 0;
    if (b === null || b === undefined || b === '') b = typeof a === 'string' ? '' : 0;
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) ? 0 : a < b ? -1 : 1;
    if (typeof a === 'boolean' || typeof b === 'boolean') {
      const x = typeof a === 'boolean' ? 2 : typeof a === 'string' ? 1 : 0;
      const y = typeof b === 'boolean' ? 2 : typeof b === 'string' ? 1 : 0;
      if (x !== y) return x < y ? -1 : 1;
      return a === b ? 0 : a ? 1 : -1;
    }
    if (typeof a === 'number') return -1; // numbers sort before text
    if (typeof b === 'number') return 1;
    const s = String(a).toLowerCase();
    const t = String(b).toLowerCase();
    return s === t ? 0 : s < t ? -1 : 1;
  };
  const criteria = (crit) => {
    crit = scalar(crit);
    if (typeof crit === 'number' || typeof crit === 'boolean') return (v) => compare(v, crit) === 0;
    const m = /^(<>|<=|>=|=|<|>)?(.*)$/.exec(String(crit));
    const op = m[1] || '=';
    const target = m[2] !== '' && !Number.isNaN(Number(m[2])) ? Number(m[2]) : m[2];
    if (typeof target === 'string' && /[*?]/.test(target) && (op === '=' || op === '<>')) {
      const re = new RegExp('^' + target.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
      return (v) => (op === '=') === re.test(text(v));
    }
    return (v) => {
      if (typeof target === 'number' && typeof v !== 'number') return op === '<>';
      const c = compare(v, target);
      return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[op];
    };
  };

  const FUNCS = {
    SUM: (a) => numbers(a).reduce((s, v) => s + v, 0),
    AVERAGE: (a) => { const n = numbers(a); if (!n.length) throw new Error('div'); return n.reduce((s, v) => s + v, 0) / n.length; },
    MIN: (a) => { const n = numbers(a); return n.length ? Math.min(...n) : 0; },
    MAX: (a) => { const n = numbers(a); return n.length ? Math.max(...n) : 0; },
    COUNT: (a) => numbers(a).length,
    COUNTA: (a) => values(a).filter((v) => v !== null && v !== undefined && v !== '').length,
    COUNTBLANK: (a) => values(a).filter((v) => v === null || v === undefined || v === '').length,
    COUNTIF: (a) => { const ok = criteria(a[1]); return values([a[0]]).filter(ok).length; },
    SUMIF: (a) => { const ok = criteria(a[1]); const src = values([a[0]]); const add = values([a[2] || a[0]]); return src.reduce((s, v, k) => s + (ok(v) && typeof add[k] === 'number' ? add[k] : 0), 0); },
    ABS: (a) => Math.abs(num(a[0])),
    ROUND: (a) => { const p = Math.pow(10, num(a[1] ?? 0)); return Math.round(num(a[0]) * p) / p; },
    INT: (a) => Math.floor(num(a[0])),
    MOD: (a) => { const d = num(a[1]); const n = num(a[0]); return n - d * Math.floor(n / d); },
    AND: (a) => values(a).every((v) => num(v) !== 0),
    OR: (a) => values(a).some((v) => num(v) !== 0),
    NOT: (a) => !num(a[0]),
    IF: (a) => (num(a[0]) !== 0 ? (a.length > 1 ? scalar(a[1]) : true) : a.length > 2 ? scalar(a[2]) : false),
    IFERROR: (a) => scalar(a[0]),
    LEN: (a) => text(a[0]).length,
    TRIM: (a) => text(a[0]).trim().replace(/\s+/g, ' '),
    UPPER: (a) => text(a[0]).toUpperCase(),
    LOWER: (a) => text(a[0]).toLowerCase(),
    LEFT: (a) => text(a[0]).slice(0, a.length > 1 ? num(a[1]) : 1),
    RIGHT: (a) => { const s = text(a[0]); const n = a.length > 1 ? num(a[1]) : 1; return n ? s.slice(-n) : ''; },
    MID: (a) => text(a[0]).substr(num(a[1]) - 1, num(a[2])),
    SEARCH: (a) => { const k = text(a[1]).toLowerCase().indexOf(text(a[0]).toLowerCase()); if (k < 0) throw new Error('value'); return k + 1; },
    FIND: (a) => { const k = text(a[1]).indexOf(text(a[0])); if (k < 0) throw new Error('value'); return k + 1; },
    EXACT: (a) => text(a[0]) === text(a[1]),
    VALUE: (a) => num(a[0]),
    ISBLANK: (a) => { const v = scalar(a[0]); return v === null || v === undefined || v === ''; },
    ISNUMBER: (a) => typeof scalar(a[0]) === 'number',
    ISTEXT: (a) => typeof scalar(a[0]) === 'string' && scalar(a[0]) !== '',
    ISERROR: (a) => /^#/.test(text(a[0])),
    ISEVEN: (a) => Math.floor(num(a[0])) % 2 === 0,
    ISODD: (a) => Math.abs(Math.floor(num(a[0])) % 2) === 1,
    ROW: (a) => (a.length ? a[0].r1 : ctx.row) + 1,
    COLUMN: (a) => (a.length ? a[0].c1 : ctx.col) + 1,
    TODAY: () => Math.floor(Date.now() / 86400000) + 25569,
    NOW: () => Date.now() / 86400000 + 25569,
    WEEKDAY: (a) => { const d = new Date(Math.round((num(a[0]) - 25569) * 86400000)).getUTCDay(); const t = a.length > 1 ? num(a[1]) : 1; return t === 2 ? ((d + 6) % 7) + 1 : t === 3 ? (d + 6) % 7 : d + 1; },
    TRUE: () => true,
    FALSE: () => false,
  };

  function primary() {
    const t = take();
    if (!t) throw new Error('formula');
    if (t.k === 'num') return t.v;
    if (t.k === 'str') return t.v;
    if (t.k === 'bool') return t.v;
    if (t.k === 'ref') {
      if (t.sheet) throw new Error('sheet'); // other sheets are not loaded here
      return parseRef(t.v, ctx.shiftR, ctx.shiftC);
    }
    if (t.k === 'fn') {
      const args = [];
      if (!isOp(')')) {
        do {
          if (isOp(',')) { args.push(null); continue; }
          args.push(comparison());
        } while (isOp(',') && take());
      }
      if (!isOp(')')) throw new Error('formula');
      take();
      const f = FUNCS[t.v];
      if (!f) throw new Error('function');
      return f(args);
    }
    if (t.k === 'op' && t.v === '(') {
      const v = comparison();
      if (!isOp(')')) throw new Error('formula');
      take();
      return v;
    }
    if (t.k === 'op' && t.v === '-') return -num(unary());
    if (t.k === 'op' && t.v === '+') return num(unary());
    throw new Error('formula');
  }
  function unary() {
    let v = primary();
    while (isOp('%')) { take(); v = num(v) / 100; }
    return v;
  }
  function power() {
    let v = unary();
    while (isOp('^')) { take(); v = Math.pow(num(v), num(unary())); }
    return v;
  }
  function product() {
    let v = power();
    while (isOp('*') || isOp('/')) {
      const op = take().v;
      const r = num(power());
      if (op === '/' && r === 0) throw new Error('div');
      v = op === '*' ? num(v) * r : num(v) / r;
    }
    return v;
  }
  function sum() {
    let v = product();
    while (isOp('+') || isOp('-')) { const op = take().v; const r = num(product()); v = op === '+' ? num(v) + r : num(v) - r; }
    return v;
  }
  function concat() {
    let v = sum();
    while (isOp('&')) { take(); v = text(v) + text(sum()); }
    return v;
  }
  function comparison() {
    let v = concat();
    while (peek() && peek().k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(peek().v)) {
      const op = take().v;
      const c = compare(v, concat());
      v = { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[op];
    }
    return v;
  }
  const result = comparison();
  if (i < tokens.length) throw new Error('formula');
  return scalar(result);
}

/** The value Excel compares for a cell: its number, or its text; blank cells are null. */
function cfValue(cell) {
  if (!cell) return null;
  if (typeof cell.raw === 'number') return cell.raw;
  if (typeof cell.raw === 'boolean') return cell.raw;
  if (cell.t === '' || cell.t === undefined) return null;
  return cell.t;
}

function cfEvaluate(formula, ctx, fallback = null) {
  if (formula === undefined || formula === null) return fallback;
  try {
    return evaluateFormula(formula, ctx);
  } catch {
    return undefined;
  }
}

function cfTruthy(v) {
  if (v === undefined || v === null || v === '') return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  return false;
}

function matchesCfRule(rule, cell, ctx, stats) {
  const value = cfValue(cell);
  const text = cell?.t || '';
  const low = text.toLowerCase();
  const ruleText = () => String(rule.text ?? (/"([^"]*)"/.exec(String(rule.formulae?.[0] || ''))?.[1] || '')).toLowerCase();
  switch (rule.type) {
    case 'expression': return cfTruthy(cfEvaluate(rule.formulae?.[0], ctx));
    case 'containsBlanks': return text.trim() === '';
    case 'notContainsBlanks': return text.trim() !== '';
    case 'containsErrors': return /^#/.test(text);
    case 'notContainsErrors': return !/^#/.test(text);
    case 'containsText': { const q = ruleText(); return !!q && low.includes(q); }
    case 'notContainsText': { const q = ruleText(); return !q || !low.includes(q); }
    case 'beginsWith': { const q = ruleText(); return !!q && low.startsWith(q); }
    case 'endsWith': { const q = ruleText(); return !!q && low.endsWith(q); }
    case 'duplicateValues': return !!stats.dups && stats.dups.has(low);
    case 'uniqueValues': return !!stats.dups && !stats.dups.has(low) && text !== '';
    case 'top10': {
      if (typeof value !== 'number' || !stats.sorted.length) return false;
      const k = Math.max(1, rule.percent ? Math.floor((stats.sorted.length * (rule.rank || 10)) / 100) : rule.rank || 10);
      const list = rule.bottom ? stats.sorted : [...stats.sorted].reverse();
      const edge = list[Math.min(k, list.length) - 1];
      return rule.bottom ? value <= edge : value >= edge;
    }
    case 'aboveAverage': {
      if (typeof value !== 'number' || !stats.sorted.length) return false;
      const above = rule.aboveAverage !== false;
      let edge = stats.mean;
      if (rule.stdDev) edge += (above ? 1 : -1) * rule.stdDev * stats.sd;
      if (rule.equalAverage) return above ? value >= edge : value <= edge;
      return above ? value > edge : value < edge;
    }
    case 'cellIs': {
      const a = cfEvaluate(rule.formulae?.[0], ctx);
      if (a === undefined) return false;
      const lhs = value === null ? (typeof a === 'string' ? '' : 0) : value;
      const cmp = (x, y) => {
        if (typeof x === 'number' && typeof y === 'number') return Math.abs(x - y) < 1e-9 * Math.max(1, Math.abs(x), Math.abs(y)) ? 0 : x < y ? -1 : 1;
        if (typeof x === 'number') return -1;
        if (typeof y === 'number') return 1;
        const s = String(x).toLowerCase();
        const t = String(y ?? '').toLowerCase();
        return s === t ? 0 : s < t ? -1 : 1;
      };
      const c1 = cmp(lhs, a);
      switch (rule.operator) {
        case 'equal': return c1 === 0;
        case 'notEqual': return c1 !== 0;
        case 'greaterThan': return c1 > 0;
        case 'lessThan': return c1 < 0;
        case 'greaterThanOrEqual': return c1 >= 0;
        case 'lessThanOrEqual': return c1 <= 0;
        case 'between':
        case 'notBetween': {
          const b = cfEvaluate(rule.formulae?.[1], ctx);
          if (b === undefined) return false;
          const lo = cmp(a, b) <= 0 ? a : b;
          const hi = lo === a ? b : a;
          const inside = cmp(lhs, lo) >= 0 && cmp(lhs, hi) <= 0;
          return rule.operator === 'between' ? inside : !inside;
        }
        default: return false;
      }
    }
    default: return false;
  }
}

/** Applies a rule's look; parts already set by a rule of higher priority are kept, as in Excel. */
function applyDxfStyle(cell, dxf, taken) {
  if (!dxf) return;
  const fill = fillColorOf(dxf.fill);
  if (fill && !taken.has('fill')) { cell.fill = fill; taken.add('fill'); }
  if (dxf.font) {
    const font = dxf.font;
    const claim = (key, has) => has && !taken.has(key) && taken.add(key);
    const set = {
      b: claim('b', font.bold !== undefined),
      i: claim('i', font.italic !== undefined),
      u: claim('u', font.underline !== undefined),
      s: claim('s', font.strike !== undefined),
      color: claim('color', !!colorOf(font.color)),
    };
    const patchFont = (f) => ({
      ...f,
      b: set.b ? !!font.bold : f.b,
      i: set.i ? !!font.italic : f.i,
      u: set.u ? !!font.underline : f.u,
      s: set.s ? !!font.strike : f.s,
      color: set.color ? colorOf(font.color) : f.color,
    });
    cell.f = patchFont(cell.f);
    if (cell.runs) cell.runs = cell.runs.map((r) => ({ ...r, f: patchFont(r.f) }));
  }
  if (dxf.border) {
    cell.bd = { ...cell.bd };
    for (const [k, side] of [['t', 'top'], ['r', 'right'], ['b', 'bottom'], ['l', 'left']]) {
      const e = edgeOf(dxf.border[side]);
      if (e && !taken.has(`bd${k}`)) { cell.bd[k] = e; taken.add(`bd${k}`); }
    }
  }
}

/** Colour of a two- or three-colour scale at a value. */
function colorScaleFill(rule, value, stats) {
  const stops = (rule.cfvo || []).map((v, k) => {
    const type = v.type;
    let at;
    if (type === 'min') at = stats.sorted[0];
    else if (type === 'max') at = stats.sorted[stats.sorted.length - 1];
    else if (type === 'percent') at = stats.sorted[0] + ((stats.sorted[stats.sorted.length - 1] - stats.sorted[0]) * Number(v.value)) / 100;
    else if (type === 'percentile') {
      const p = (Number(v.value) / 100) * (stats.sorted.length - 1);
      const lo = Math.floor(p);
      at = stats.sorted[lo] + (stats.sorted[Math.min(lo + 1, stats.sorted.length - 1)] - stats.sorted[lo]) * (p - lo);
    } else at = Number(v.value);
    return { at, color: colorOf(rule.color?.[k]) || '#ffffff' };
  });
  if (stops.length < 2 || stops.some((s) => !isFinite(s.at))) return null;
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  if (value <= stops[0].at) return stops[0].color;
  for (let k = 1; k < stops.length; k++) {
    if (value <= stops[k].at) {
      const span = stops[k].at - stops[k - 1].at;
      return mix(stops[k - 1].color, stops[k].color, span ? (value - stops[k - 1].at) / span : 1);
    }
  }
  return stops[stops.length - 1].color;
}

function applyConditionalFormatting(ws, rowsData, maxR, maxC) {
  const cfs = ws.conditionalFormattings;
  if (!cfs || !cfs.length) return { maxR, maxC };
  const entries = [];
  for (const cf of cfs) {
    const ranges = String(cf.ref || '').split(/\s+/).map(parseCellOrRange).filter(Boolean);
    for (const rule of cf.rules || []) {
      if (rule.style || rule.type === 'colorScale') entries.push({ ranges, rule, priority: rule.priority ?? 9999 });
    }
  }
  entries.sort((a, b) => a.priority - b.priority);
  if (!entries.length) return { maxR, maxC };

  const valueAt = (r, c) => cfValue(rowsData[r]?.[c]);
  const stopped = new Set();
  const taken = new Map();
  for (const { ranges, rule } of entries) {
    // whole-range facts some rules need: duplicates, sorted numbers, mean and spread
    const stats = { dups: null, sorted: [], mean: 0, sd: 0 };
    if (/^(duplicateValues|uniqueValues|top10|aboveAverage|colorScale)$/.test(rule.type)) {
      const counts = new Map();
      for (const rg of ranges) {
        for (let r = rg.r1; r <= Math.min(rg.r2, maxR); r++) {
          for (let c = rg.c1; c <= Math.min(rg.c2, maxC); c++) {
            const cell = rowsData[r]?.[c];
            const t = (cell?.t || '').toLowerCase();
            if (t) counts.set(t, (counts.get(t) || 0) + 1);
            const v = cfValue(cell);
            if (typeof v === 'number') stats.sorted.push(v);
          }
        }
      }
      stats.dups = new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k));
      stats.sorted.sort((a, b) => a - b);
      if (stats.sorted.length) {
        stats.mean = stats.sorted.reduce((s, v) => s + v, 0) / stats.sorted.length;
        stats.sd = Math.sqrt(stats.sorted.reduce((s, v) => s + (v - stats.mean) ** 2, 0) / Math.max(1, stats.sorted.length - 1));
      }
    }
    const top = ranges[0] || { r1: 0, c1: 0 };
    for (const rg of ranges) {
      const rEnd = Math.min(rg.r2, Math.max(maxR, 0));
      const cEnd = Math.min(rg.c2, Math.max(maxC, 0));
      for (let r = rg.r1; r <= rEnd; r++) {
        for (let c = rg.c1; c <= cEnd; c++) {
          const key = `${r},${c}`;
          if (stopped.has(key)) continue;
          const cell = rowsData[r]?.[c];
          if (!cell) continue;
          if (!taken.has(key)) taken.set(key, new Set());
          if (rule.type === 'colorScale') {
            const v = cfValue(cell);
            if (typeof v !== 'number' || taken.get(key).has('fill')) continue;
            const fill = colorScaleFill(rule, v, stats);
            if (fill) { cell.fill = fill; taken.get(key).add('fill'); }
            continue;
          }
          const ctx = { value: valueAt, row: r, col: c, shiftR: r - top.r1, shiftC: c - top.c1 };
          if (matchesCfRule(rule, cell, ctx, stats)) {
            applyDxfStyle(cell, rule.style, taken.get(key));
            if (rule.stopIfTrue) stopped.add(key);
          }
        }
      }
    }
  }
  return { maxR, maxC };
}

/* ---------------------------------------------------------------- xlsx -- */

function parseRange(ref) {
  const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(ref);
  if (!m) return null;
  const col = (s) => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  return { c1: col(m[1]) - 1, r1: +m[2] - 1, c2: col(m[3]) - 1, r2: +m[4] - 1 };
}

function fromWorksheet(ws, sheetXml, xmlInfo) {
  const rtl = !!(ws.views && ws.views[0] && ws.views[0].rightToLeft);
  const cellSizes = parseSheetCellSizes(sheetXml, xmlInfo);
  const rowsData = [];
  const rowHeights = [];
  const hiddenRows = new Set();
  let maxR = -1;
  let maxC = -1;

  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const r = rowNumber - 1;
    if (row.hidden) hiddenRows.add(r);
    if (row.height) rowHeights[r] = (row.height * 4) / 3;
    const cells = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const c = colNumber - 1;
      const isSlave = cell.master && cell.master !== cell;
      const { text, num, runs, raw } = isSlave ? { text: '', num: false, raw: null } : displayText(cell);
      const szOverride = cellSizes.get(cell.address);
      const style = styleOf(cell, szOverride?.xfSz);
      if (runs && runs.length >= 1) {
        const mapped = runs.map((run, idx) => symbolRun({ t: run.text, f: runFont(style.f, run.font, szOverride?.runSz?.[idx]) }));
        style.f = mapped[0].f;
        if (mapped.length > 1 || mapped[0].f.vert) style.runs = mapped;
      }
      let shown = text;
      if (style.runs) shown = style.runs.map((run) => run.t).join('');
      else if (isSymbolFont(style.f.name)) {
        shown = symbolText(text, style.f.name);
        style.f = { ...style.f, name: SYMBOL_FONT };
      }
      if (!shown && !style.fill && !hasBorder(style)) return;
      cells[c] = { t: shown, num, raw, ...style };
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
    });
    rowsData[r] = cells;
  });

  applyConditionalFormatting(ws, rowsData, maxR, maxC);

  const merges = (ws.model.merges || []).map(parseRange).filter(Boolean);
  for (const m of merges) {
    maxR = Math.max(maxR, m.r2);
    maxC = Math.max(maxC, m.c2);
  }
  // a sheet that holds only drawings (pen notes, pictures) is still worth printing
  if ((maxR < 0 || maxC < 0) && sheetXml && /<drawing[ >]/.test(sheetXml)) { maxR = 0; maxC = 0; }
  if (maxR < 0 || maxC < 0) return null;

  const defaultColPx = ws.properties?.defaultColWidth ? ws.properties.defaultColWidth * COLUMN.unit : COLUMN.basePx;
  const colW = [];
  for (let c = 0; c <= maxC; c++) {
    const col = ws.getColumn(c + 1);
    colW[c] = col.hidden ? 0 : col.width ? col.width * COLUMN.unit : defaultColPx;
  }
  const rows = [];
  const rowH = [];
  for (let r = 0; r <= maxR; r++) {
    rows[r] = rowsData[r] || [];
    rowH[r] = hiddenRows.has(r) ? 0 : rowHeights[r] || null;
  }
  const sheet = { name: ws.name, rtl, nR: maxR + 1, nC: maxC + 1, colW, rowH, rows, merges, defaultRowH: ((ws.properties?.defaultRowHeight || 15) * 4) / 3, defaultColW: defaultColPx, images: [], charts: [], shapes: [], titles: null, breaks: new Set(), offR: 0, offC: 0 };

  // print area: only that part of the sheet is printed, as in Excel
  const setup = ws.pageSetup || {};
  const areaText = String(setup.printArea || '').replace(/^[^!]*!/, '');
  const area = areaText && !areaText.includes(',') ? parseRange(areaText.replace(/\$/g, '')) : null;
  sheet.hasPrintArea = !!area;
  if (area && READ_OPTIONS.printArea) cropSheet(sheet, area);
  trimEmptyEdges(sheet);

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
/** Drops the empty, only-formatted rows and columns after the last cell that holds something. */
function trimEmptyEdges(sheet) {
  let lastR = -1;
  let lastC = -1;
  sheet.rows.forEach((row, r) => row.forEach((cell, c) => {
    if (cell && cell.t !== '' && cell.t != null) { lastR = Math.max(lastR, r); lastC = Math.max(lastC, c); }
  }));
  if (lastR < 0) return; // nothing written: keep it as it is (drawings, empty forms)
  for (const m of sheet.merges) if (m.r1 <= lastR && m.c1 <= lastC) { lastR = Math.max(lastR, m.r2); lastC = Math.max(lastC, m.c2); }
  if (lastR + 1 >= sheet.nR && lastC + 1 >= sheet.nC) return;
  cropSheet(sheet, { r1: 0, c1: 0, r2: Math.min(lastR, sheet.nR - 1), c2: Math.min(lastC, sheet.nC - 1) });
}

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
  sheet.offR += a.r1;
  sheet.offC += a.c1;
}

/**
 * Pen/ink drawings and other items that Excel stores as "content part with a picture fallback":
 * the library skips them, so the fallback pictures are read here, straight from the file.
 */
async function attachFallbackPictures(sheet, drawingXml, drawingPath, zipXml) {
  if (!drawingXml || typeof DOMParser === 'undefined') return;
  const EMU = 9525;
  const slash = drawingPath.lastIndexOf('/');
  const dir = drawingPath.slice(0, slash);
  const rels = parseRels(zipXml.get(`${dir}/_rels/${drawingPath.slice(slash + 1)}.rels`));
  const doc = new DOMParser().parseFromString(drawingXml, 'application/xml');
  const point = (el) => ({
    col: +(childByLocal(el, 'col')?.textContent || 0) - sheet.offC,
    dx: +(childByLocal(el, 'colOff')?.textContent || 0) / EMU,
    row: +(childByLocal(el, 'row')?.textContent || 0) - sheet.offR,
    dy: +(childByLocal(el, 'rowOff')?.textContent || 0) / EMU,
  });
  for (const anchor of doc.documentElement.children) {
    if (anchor.localName !== 'twoCellAnchor' && anchor.localName !== 'oneCellAnchor') continue;
    const alt = [...anchor.children].find((el) => el.localName === 'AlternateContent');
    const fallback = alt && [...alt.children].find((el) => el.localName === 'Fallback');
    const blip = fallback && fallback.getElementsByTagNameNS('*', 'blip')[0];
    if (!blip) continue;
    const rId = [...blip.attributes].find((a) => a.localName === 'embed')?.value;
    const target = rId && rels.get(rId);
    const bytes = target && zipXml.get(normalizeZipPath(dir, target));
    const from = childByLocal(anchor, 'from');
    if (!(bytes instanceof Uint8Array) || !from) continue;
    try {
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const to = anchor.localName === 'twoCellAnchor' ? childByLocal(anchor, 'to') : null;
      const ext = childByLocal(anchor, 'ext');
      sheet.images.push({
        bitmap,
        tl: point(from),
        br: to ? point(to) : null,
        w: ext ? (+ext.getAttribute('cx') || 0) / EMU : bitmap.width,
        h: ext ? (+ext.getAttribute('cy') || 0) / EMU : bitmap.height,
      });
    } catch {
      // an unreadable picture is skipped
    }
  }
}

/* ------------------------------------------------------- charts & header -- */

/** Colour of a DrawingML fill (srgbClr / schemeClr with lumMod, lumOff, tint), or null. */
function chartColor(el) {
  if (!el) return null;
  const fill = childByLocal(el, 'solidFill');
  const c = fill && fill.children[0];
  if (!c) return null;
  let hex = null;
  if (c.localName === 'srgbClr') hex = c.getAttribute('val');
  else if (c.localName === 'schemeClr') {
    const idx = THEME_INDEX[c.getAttribute('val')];
    hex = idx === undefined ? null : String(THEME[idx] || '000000').replace('#', '');
  } else if (c.localName === 'sysClr') hex = c.getAttribute('lastClr') || '000000';
  if (!hex) return null;
  const val = (name) => {
    const m = childByLocal(c, name);
    return m ? (+m.getAttribute('val') || 0) / 100000 : null;
  };
  const mod = val('lumMod');
  const off = val('lumOff');
  const tint = val('tint');
  if (mod !== null || off !== null) return applyTint(hex, 0, mod === null ? 1 : mod, off || 0);
  if (tint !== null) return applyTint(hex, tint - 1);
  return '#' + hex;
}

function chartPoints(cache) {
  const out = { count: 0, vals: [] };
  if (!cache) return out;
  out.count = +(childByLocal(cache, 'ptCount')?.getAttribute('val') || 0);
  out.format = childByLocal(cache, 'formatCode')?.textContent || 'General';
  for (const pt of childrenByLocal(cache, 'pt')) out.vals[+pt.getAttribute('idx')] = childByLocal(pt, 'v')?.textContent ?? '';
  return out;
}

/** A line's look from <a:ln>: colour, width in px and dash, or null when the line is switched off. */
function chartLine(ln, fallback) {
  if (ln && childByLocal(ln, 'noFill')) return null;
  const color = (ln && chartColor(ln)) || fallback;
  if (!color) return null;
  const w = ln && ln.getAttribute('w') ? (+ln.getAttribute('w') / 12700) * (4 / 3) : 1.5;
  const dash = ln && childByLocal(ln, 'prstDash')?.getAttribute('val');
  return { color, w, dash: dash && dash !== 'solid' ? dash : null };
}

const CHART_ACCENTS = () => [4, 5, 6, 7, 8, 9].map((i) => '#' + String(THEME[i] || '4472C4').replace('#', ''));

function chartText(el) {
  if (!el) return '';
  return [...el.getElementsByTagNameNS('*', 't')].map((t) => t.textContent).join('');
}

/** Excel's automatic axis: a little room past the data, then whole steps of 1, 2 or 5 x 10^n. */
function niceAxis(lo, hi, fixed) {
  if (!isFinite(lo) || !isFinite(hi)) { lo = 0; hi = 1; }
  if (lo === hi) { hi = lo === 0 ? 1 : hi + Math.abs(hi) * 0.1; lo = lo > 0 && fixed.min === undefined ? 0 : lo; }
  let min = lo;
  let max = hi;
  if (lo >= 0 && (hi - lo) / hi >= 1 / 6) min = 0;
  else if (hi <= 0 && (hi - lo) / -lo >= 1 / 6) max = 0;
  const span = (max - min) || 1;
  if (max !== 0 || hi > 0) max = max + span * 0.05;
  if (min !== 0) min = min - span * 0.05;
  let step = fixed.step;
  if (!step) {
    const raw = (max - min) / 7;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    step = [1, 2, 5, 10].map((k) => k * p).reduce((a, b) => (Math.abs(Math.log(b / raw)) < Math.abs(Math.log(a / raw)) ? b : a));
  }
  min = fixed.min !== undefined ? fixed.min : Math.floor(min / step + 1e-9) * step;
  max = fixed.max !== undefined ? fixed.max : Math.ceil(max / step - 1e-9) * step;
  if (max <= min) max = min + step;
  return { min, max, step };
}

function readAxis(el) {
  const scaling = childByLocal(el, 'scaling');
  const num = (name) => {
    const v = childByLocal(scaling, name)?.getAttribute('val');
    return v === null || v === undefined ? undefined : +v;
  };
  const grid = childByLocal(el, 'majorGridlines');
  const spPr = childByLocal(el, 'spPr');
  const numFmt = childByLocal(el, 'numFmt');
  return {
    id: childByLocal(el, 'axId')?.getAttribute('val'),
    kind: el.localName,
    reverse: childByLocal(scaling, 'orientation')?.getAttribute('val') === 'maxMin',
    deleted: childByLocal(el, 'delete')?.getAttribute('val') === '1',
    noLabels: childByLocal(el, 'tickLblPos')?.getAttribute('val') === 'none',
    fixed: { min: num('min'), max: num('max'), step: childByLocal(el, 'majorUnit') ? +childByLocal(el, 'majorUnit').getAttribute('val') : undefined },
    grid: grid ? (chartLine(childByLocal(childByLocal(grid, 'spPr'), 'ln'), '#d9d9d9') || null) : null,
    line: chartLine(spPr && childByLocal(spPr, 'ln'), null),
    format: numFmt && numFmt.getAttribute('sourceLinked') !== '1' ? numFmt.getAttribute('formatCode') : null,
    between: childByLocal(el, 'crossBetween')?.getAttribute('val') !== 'midCat',
    cross: childByLocal(el, 'crossAx')?.getAttribute('val'),
  };
}

/** A value as the chart shows it: fill characters (*x) become one space, and a zero section without digits (accounting "-") is shown as written. */
function formatChartValue(v, format) {
  let code = String(format || 'General').replace(/\*./g, ' ');
  const sections = code.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  if (v === 0 && sections.length > 2 && !/[0#]/.test(sections[2].replace(/"[^"]*"/g, ''))) {
    return sections[2].replace(/_./g, '').replace(/\?/g, '').replace(/"([^"]*)"/g, '$1').replace(/\s+/g, ' ').trim();
  }
  return String(formatValue(v, code)).replace(/\s+/g, ' ').trim();
}

/** Everything a printout of the chart needs, already measured and formatted. */
function parseChartXml(xml) {
  if (!xml || typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const chartEl = doc.getElementsByTagNameNS('*', 'chart')[0];
  const area = chartEl && childByLocal(chartEl, 'plotArea');
  if (!area) return null;
  const accents = CHART_ACCENTS();
  const axes = new Map();
  for (const el of area.children) if (/^(catAx|valAx|dateAx|serAx)$/.test(el.localName)) { const a = readAxis(el); axes.set(a.id, a); }

  const groups = [];
  let serialIndex = 0;
  for (const el of area.children) {
    const m = /^(bar|bar3D|line|line3D|pie|pie3D|ofPie|doughnut|scatter|area|area3D|radar|bubble)Chart$/.exec(el.localName);
    if (!m) continue;
    let type = m[1].replace('3D', '');
    if (type === 'ofPie') type = 'pie';
    if (type === 'bubble') type = 'scatter';
    const scatterStyle = childByLocal(el, 'scatterStyle')?.getAttribute('val') || '';
    const vary = childByLocal(el, 'varyColors')?.getAttribute('val') === '1';
    const series = [];
    for (const ser of childrenByLocal(el, 'ser')) {
      const idx = +(childByLocal(ser, 'idx')?.getAttribute('val') ?? serialIndex);
      serialIndex++;
      const auto = accents[idx % 6];
      const spPr = childByLocal(ser, 'spPr');
      const ln = spPr && childByLocal(spPr, 'ln');
      const name = chartPoints(childByLocal(ser, 'tx')?.getElementsByTagNameNS('*', 'strCache')[0]).vals[0] || childByLocal(ser, 'tx')?.textContent || '';
      const catEl = childByLocal(ser, 'cat') || childByLocal(ser, 'xVal');
      const catCache = catEl && (catEl.getElementsByTagNameNS('*', 'strCache')[0] || catEl.getElementsByTagNameNS('*', 'numCache')[0]);
      const cats = chartPoints(catCache);
      const valEl = childByLocal(ser, 'val') || childByLocal(ser, 'yVal');
      const vals = chartPoints(valEl && valEl.getElementsByTagNameNS('*', 'numCache')[0]);
      const count = Math.max(vals.count, cats.count, vals.vals.length);
      const ys = Array.from({ length: count }, (_, i) => (vals.vals[i] === undefined || vals.vals[i] === '' ? null : +vals.vals[i]));
      const xs = type === 'scatter' ? Array.from({ length: count }, (_, i) => (cats.vals[i] === undefined || cats.vals[i] === '' || isNaN(+cats.vals[i]) ? null : +cats.vals[i])) : null;
      const markerEl = childByLocal(ser, 'marker');
      let marker = null;
      const symbol = markerEl ? childByLocal(markerEl, 'symbol')?.getAttribute('val') : null;
      const wantsMarker = (type === 'scatter' && !/^(line|smooth)$/.test(scatterStyle)) || type === 'line' || type === 'radar';
      if (symbol !== 'none' && (markerEl || wantsMarker) && !(type === 'line' && childByLocal(el, 'marker')?.getAttribute('val') === '0' && !markerEl)) {
        const mSp = markerEl && childByLocal(markerEl, 'spPr');
        marker = {
          symbol: symbol || 'circle',
          size: (+(markerEl && childByLocal(markerEl, 'size')?.getAttribute('val')) || 5) * (4 / 3),
          fill: (mSp && chartColor(mSp)) || auto,
          line: chartLine(mSp && childByLocal(mSp, 'ln'), auto),
        };
      }
      const points = [];
      for (const dPt of childrenByLocal(ser, 'dPt')) points[+childByLocal(dPt, 'idx').getAttribute('val')] = chartColor(childByLocal(dPt, 'spPr'));
      const trendEl = childByLocal(ser, 'trendline');
      const trendSp = trendEl && childByLocal(trendEl, 'spPr');
      const dl = childByLocal(ser, 'dLbls') || childByLocal(el, 'dLbls');
      const flag = (name) => !!dl && childByLocal(dl, name)?.getAttribute('val') === '1';
      const lineOff = type === 'scatter' && scatterStyle === 'marker' && !ln;
      series.push({
        name: String(name).trim(),
        fill: (spPr && chartColor(spPr)) || auto,
        line: lineOff ? null : chartLine(ln, type === 'line' || type === 'scatter' || type === 'radar' ? auto : null),
        lineW: type === 'line' || type === 'scatter' ? 2.25 * (4 / 3) : 1,
        marker,
        smooth: childByLocal(ser, 'smooth')?.getAttribute('val') === '1' || /smooth/.test(scatterStyle) && childByLocal(ser, 'smooth')?.getAttribute('val') !== '0',
        cats: cats.vals.map((v) => (v === undefined ? '' : String(v).trim())),
        catFormat: cats.format,
        xs,
        ys,
        format: vals.format,
        points,
        vary,
        trend: trendEl ? { type: childByLocal(trendEl, 'trendlineType')?.getAttribute('val') || 'linear', line: chartLine(trendSp && childByLocal(trendSp, 'ln'), auto) } : null,
        labels: { val: flag('showVal'), pct: flag('showPercent'), cat: flag('showCatName'), pos: dl && childByLocal(dl, 'dLblPos')?.getAttribute('val') },
      });
    }
    if (!series.length) continue;
    const axIds = childrenByLocal(el, 'axId').map((a) => a.getAttribute('val'));
    groups.push({
      type,
      dir: childByLocal(el, 'barDir')?.getAttribute('val') || 'col',
      grouping: childByLocal(el, 'grouping')?.getAttribute('val') || 'clustered',
      gap: +(childByLocal(el, 'gapWidth')?.getAttribute('val') ?? 150) / 100,
      overlap: +(childByLocal(el, 'overlap')?.getAttribute('val') ?? (/stacked/i.test(childByLocal(el, 'grouping')?.getAttribute('val') || '') ? 100 : 0)) / 100,
      hole: +(childByLocal(el, 'holeSize')?.getAttribute('val') ?? 50) / 100,
      firstAngle: +(childByLocal(el, 'firstSliceAng')?.getAttribute('val') || 0),
      series,
      axes: axIds.map((id) => axes.get(id)).filter(Boolean),
    });
  }
  if (!groups.length) return null;

  // value ranges and tick labels, per axis
  for (const g of groups) {
    if (g.type === 'pie' || g.type === 'doughnut') continue;
    const [first, second] = g.axes;
    let catAx = g.type === 'scatter' ? null : first;
    let valAx = g.type === 'scatter' ? second : second;
    const xAx = g.type === 'scatter' ? first : null;
    if (catAx && catAx.kind === 'valAx' && valAx && valAx.kind !== 'valAx') [catAx, valAx] = [valAx, catAx];
    g.catAx = catAx;
    g.valAx = valAx;
    g.xAx = xAx;
    const stacked = /stacked/i.test(g.grouping) && g.type !== 'scatter';
    const percent = /percent/i.test(g.grouping);
    const n = Math.max(...g.series.map((s) => s.ys.length));
    let lo = Infinity;
    let hi = -Infinity;
    if (stacked) {
      for (let i = 0; i < n; i++) {
        let pos = 0;
        let neg = 0;
        for (const s of g.series) { const v = s.ys[i] || 0; if (v >= 0) pos += v; else neg += v; }
        lo = Math.min(lo, neg); hi = Math.max(hi, pos);
      }
      if (percent) { lo = Math.min(0, lo); hi = 1; }
    } else for (const s of g.series) for (const v of s.ys) if (v !== null) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (g.type === 'bar' || g.type === 'area') { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (valAx) {
      const scale = percent ? { min: Math.min(0, lo), max: 1, step: valAx.fixed.step || 0.1 } : niceAxis(lo, hi, valAx.fixed);
      const fmt = percent ? '0%' : valAx.format || g.series[0].format;
      valAx.scale = scale;
      valAx.ticks = [];
      for (let v = scale.min; v <= scale.max + scale.step * 1e-6; v += scale.step) valAx.ticks.push({ v: Math.abs(v) < scale.step * 1e-9 ? 0 : v, label: formatChartValue(Math.abs(v) < scale.step * 1e-9 ? 0 : v, fmt) });
    }
    if (xAx) {
      let xl = Infinity;
      let xh = -Infinity;
      for (const s of g.series) {
        // Excel numbers the points 1, 2, 3... only when the series has no x values at all
        if (s.xs.every((x) => x === null)) s.xs = s.xs.map((_, i) => i + 1);
        s.xs.forEach((x) => { if (x !== null) { xl = Math.min(xl, x); xh = Math.max(xh, x); } });
      }
      const scale = niceAxis(xl, xh, xAx.fixed);
      const fmt = xAx.format || g.series[0].catFormat;
      xAx.scale = scale;
      xAx.ticks = [];
      for (let v = scale.min; v <= scale.max + scale.step * 1e-6; v += scale.step) xAx.ticks.push({ v, label: formatChartValue(v, fmt) });
    }
    if (catAx) {
      const longest = g.series.reduce((a, s) => (s.cats.length > a.length ? s.cats : a), []);
      const fmt = catAx.format || g.series[0].catFormat;
      catAx.count = Math.max(n, longest.length);
      catAx.labels = Array.from({ length: catAx.count }, (_, i) => {
        const v = longest[i];
        return v !== undefined && v !== '' && !isNaN(+v) && fmt && fmt !== 'General' ? formatChartValue(+v, fmt) : v || '';
      });
    }
    for (const s of g.series) s.texts = s.ys.map((v) => (v === null ? '' : formatChartValue(v, s.format)));
  }

  const legendEl = childByLocal(chartEl, 'legend');
  const titleEl = childByLocal(chartEl, 'title');
  const autoDeleted = childByLocal(chartEl, 'autoTitleDeleted')?.getAttribute('val') === '1';
  let title = titleEl ? chartText(titleEl) : '';
  if (titleEl && !title && !autoDeleted && groups[0].series.length === 1) title = groups[0].series[0].name;
  const space = doc.documentElement;
  const spPr = childByLocal(space, 'spPr');
  const lnEl = spPr && childByLocal(spPr, 'ln');
  return {
    groups,
    title,
    legend: legendEl ? childByLocal(legendEl, 'legendPos')?.getAttribute('val') || 'r' : null,
    bg: spPr && childByLocal(spPr, 'noFill') ? null : (spPr && chartColor(spPr)) || '#ffffff',
    border: spPr ? chartLine(lnEl, null) : { color: '#d9d9d9', w: 1 },
    rounded: childByLocal(space, 'roundedCorners')?.getAttribute('val') !== '0',
  };
}

/** Charts of a drawing part, placed like pictures. */
function attachCharts(sheet, drawingXml, drawingPath, zipXml) {
  if (!drawingXml || typeof DOMParser === 'undefined') return;
  const EMU = 9525;
  const slash = drawingPath.lastIndexOf('/');
  const dir = drawingPath.slice(0, slash);
  const rels = parseRels(zipXml.get(`${dir}/_rels/${drawingPath.slice(slash + 1)}.rels`));
  const doc = new DOMParser().parseFromString(drawingXml, 'application/xml');
  const point = (el) => ({
    col: +(childByLocal(el, 'col')?.textContent || 0) - sheet.offC,
    dx: +(childByLocal(el, 'colOff')?.textContent || 0) / EMU,
    row: +(childByLocal(el, 'row')?.textContent || 0) - sheet.offR,
    dy: +(childByLocal(el, 'rowOff')?.textContent || 0) / EMU,
  });
  for (const anchor of doc.documentElement.children) {
    if (anchor.localName !== 'twoCellAnchor' && anchor.localName !== 'oneCellAnchor') continue;
    const chartEl = anchor.getElementsByTagNameNS('*', 'chart')[0];
    const rId = chartEl && [...chartEl.attributes].find((a) => a.localName === 'id')?.value;
    const target = rId && rels.get(rId);
    const from = childByLocal(anchor, 'from');
    if (!target || !from) continue;
    const chart = parseChartXml(zipXml.get(normalizeZipPath(dir, target)));
    if (!chart) continue;
    const to = anchor.localName === 'twoCellAnchor' ? childByLocal(anchor, 'to') : null;
    const ext = childByLocal(anchor, 'ext');
    sheet.charts.push({
      chart,
      tl: point(from),
      br: to ? point(to) : null,
      w: ext ? (+ext.getAttribute('cx') || 0) / EMU : 400,
      h: ext ? (+ext.getAttribute('cy') || 0) / EMU : 250,
    });
  }
}

/** The picture Excel prints in the page header (usually a logo), read from the sheet's header drawing. */
async function attachHeaderImage(sheet, sheetPath, zipXml, ws) {
  const xml = zipXml.get(sheetPath) || '';
  const hf = /<legacyDrawingHF[^>]*?r:id="([^"]+)"/.exec(xml);
  if (!hf || !/&amp;G|&G/.test(xml)) return;
  const slash = sheetPath.lastIndexOf('/');
  const dir = sheetPath.slice(0, slash);
  const rels = parseRels(zipXml.get(`${dir}/_rels/${sheetPath.slice(slash + 1)}.rels`));
  const vmlPath = normalizeZipPath(dir, rels.get(hf[1]));
  const vml = zipXml.get(vmlPath);
  if (!vml) return;
  const vslash = vmlPath.lastIndexOf('/');
  const vrels = parseRels(zipXml.get(`${vmlPath.slice(0, vslash)}/_rels/${vmlPath.slice(vslash + 1)}.rels`));
  // which part of the header holds the picture: &L, &C or &R
  const header = /<oddHeader>([^<]*)<\/oddHeader>/.exec(xml)?.[1].replace(/&amp;/g, '&') || '';
  const sections = header.split(/&(?=[LCR])/);
  const align = (sections.find((s) => s.includes('&G')) || 'C')[0];
  const shapes = [...vml.matchAll(/<v:shape\b[^>]*?id="([A-Z]{2})"[^>]*?style='([^']*)'[^>]*>\s*<v:imagedata[^>]*?o:relid="([^"]+)"/g)];
  const pick = shapes.find((m) => m[1][0] === align) || shapes[0];
  if (!pick) return;
  const size = (name) => {
    const m = new RegExp(`${name}:([0-9.]+)pt`).exec(pick[2]);
    return m ? (+m[1] * 4) / 3 : 0;
  };
  const bytes = zipXml.get(normalizeZipPath(vmlPath.slice(0, vslash), vrels.get(pick[3])));
  if (!(bytes instanceof Uint8Array)) return;
  try {
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const setup = ws.pageSetup || {};
    const zoom = setup.fitToPage ? 1 : (setup.scale || 100) / 100;
    sheet.headerImage = { bitmap, w: (size('width') || bitmap.width) * zoom, h: (size('height') || bitmap.height) * zoom, align };
  } catch {
    // an unreadable picture is skipped
  }
}

/** Makes the grid at least as big as the pictures placed on it, so nothing falls outside the page. */
function growToFit(sheet) {
  let needR = sheet.nR;
  let needC = sheet.nC;
  for (const img of [...sheet.images, ...(sheet.charts || [])]) {
    needR = Math.max(needR, (img.br ? img.br.row : img.tl.row + Math.ceil(img.h / sheet.defaultRowH)) + 1);
    needC = Math.max(needC, (img.br ? img.br.col : img.tl.col + Math.ceil(img.w / sheet.defaultColW)) + 1);
  }
  while (sheet.nR < needR) { sheet.rows.push([]); sheet.rowH.push(null); sheet.nR++; }
  while (sheet.nC < needC) { sheet.colW.push(sheet.defaultColW); sheet.nC++; }
}

/** Pictures and vector shapes placed on the sheet. */
async function attachDrawings(sheet, ws, workbook, sheetPath, zipXml) {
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

  if (sheetPath && zipXml.size) {
    const sheetXml = zipXml.get(sheetPath) || '';
    const drMatch = /<drawing\b[^>]*?\br:id="([^"]+)"/.exec(sheetXml);
    if (drMatch) {
      const slash = sheetPath.lastIndexOf('/');
      const dir = slash >= 0 ? sheetPath.slice(0, slash) : '';
      const file = slash >= 0 ? sheetPath.slice(slash + 1) : sheetPath;
      const rels = parseRels(zipXml.get(`${dir}/_rels/${file}.rels`));
      const target = rels.get(drMatch[1]);
      if (target) {
        const drawingXml = zipXml.get(normalizeZipPath(dir, target));
        sheet.shapes = parseSheetShapes(drawingXml, sheet);
        const drawingPath = normalizeZipPath(dir, target);
        await attachFallbackPictures(sheet, drawingXml, drawingPath, zipXml);
        attachCharts(sheet, drawingXml, drawingPath, zipXml);
      }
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
  THEME = [...DEFAULT_THEME];
  const data = parseCsv(text.replace(/^﻿/, ''));
  const nR = data.length;
  const nC = Math.max(0, ...data.map((r) => r.length));
  if (!nR || !nC) return null;
  const base = { f: { name: 'Calibri', sz: 11, b: false, i: false, u: false, s: false, vert: null, color: '#000000' }, fill: null, h: 'general', v: 'bottom', wrap: false, indent: 0, bd: { t: null, r: null, b: null, l: null } };
  const colW = Array.from({ length: nC }, (_, c) => {
    const longest = Math.max(...data.map((r) => (r[c] || '').length), 4);
    return Math.min(60, Math.max(8, longest)) * 7 + 10;
  });
  const rows = data.map((r) => r.map((t) => ({ t, num: /^-?[\d.,]+%?$/.test(t.trim()) && t.trim() !== '', ...base })));
  return { name, rtl: false, nR, nC, colW, rowH: Array(nR).fill(null), rows, merges: [], defaultRowH: 20, defaultColW: 70, images: [], shapes: [], titles: null, breaks: new Set(), offR: 0, offC: 0 };
}

/* -------------------------------------------------------------- public -- */

/* Column widths are stored in "characters": widths of the digit 0 in the workbook's Normal font. Excel
 * turns them into page width with the digit width it measures at 120 dpi (a 0.8 factor to CSS pixels);
 * measured in Excel for these fonts and sizes. */
const DIGIT_WIDTH = { calibri: 0.513, arial: 0.556, 'times new roman': 0.5, tahoma: 0.546, 'aptos narrow': 0.49, aptos: 0.545, 'simplified arabic': 0.55, cambria: 0.555, 'segoe ui': 0.55, verdana: 0.636, 'traditional arabic': 0.5, 'sakkal majalla': 0.45, 'arial narrow': 0.456, 'courier new': 0.6, georgia: 0.62, 'trebuchet ms': 0.524 };
let COLUMN = { unit: 7.2, basePx: 64 };

/**
 * The Normal font decides column widths. A theme font ("minor"/"major" scheme) is the theme's font for Arabic
 * script when the theme names one, as Excel does on Arabic Windows; otherwise the font named in the file.
 */
function columnMetrics(zipXml) {
  const styles = zipXml.get('xl/styles.xml') || '';
  const theme = zipXml.get('xl/theme/theme1.xml') || '';
  const fonts = /<fonts\b[^>]*>([\s\S]*?)<\/fonts>/.exec(styles)?.[1].match(/<font\b[\s\S]*?<\/font>|<font\b[^>]*\/>/g) || [];
  const styleXf = /<cellStyleXfs\b[^>]*>\s*<xf\b[^>]*?fontId="(\d+)"/.exec(styles);
  const font = fonts[styleXf ? +styleXf[1] : 0] || '';
  let name = /<name\s+val="([^"]+)"/.exec(font)?.[1] || 'Calibri';
  const size = +(/<sz\s+val="([^"]+)"/.exec(font)?.[1] || 11);
  const scheme = /<scheme\s+val="(minor|major)"/.exec(font)?.[1];
  if (scheme) {
    const block = new RegExp(`<a:${scheme}Font>([\\s\\S]*?)</a:${scheme}Font>`).exec(theme)?.[1] || '';
    const arabic = /<a:font\s+script="Arab"\s+typeface="([^"]+)"/.exec(block)?.[1];
    if (arabic) name = arabic;
  }
  const ratio = DIGIT_WIDTH[name.toLowerCase()] || 0.55;
  const digit = Math.max(5, Math.round(((size * 120) / 72) * ratio));
  // the default width: 8 digits plus padding, rounded up to whole 8-pixel steps
  return { unit: digit * 0.8, basePx: Math.ceil((8 * digit + 5) / 8) * 8 * 0.8 };
}

/** `printArea: true` keeps only the print area a sheet defines; by default the whole sheet is read. */
let READ_OPTIONS = { printArea: false };

export async function readWorkbook(file, options = {}) {
  READ_OPTIONS = { printArea: !!options.printArea };
  const lower = file.name.toLowerCase();
  const baseName = file.name.replace(/\.[^.]+$/, '');
  if (lower.endsWith('.csv')) {
    const sheet = fromCsv(await file.text(), baseName);
    return { name: baseName, sheets: sheet ? [sheet] : [] };
  }
  if (!/\.(xlsx|xlsm)$/.test(lower)) throw new Error('format');
  const buffer = await file.arrayBuffer();
  const zipXml = await readZipXml(buffer);
  const xmlInfo = inspectWorkbookXml(zipXml);
  const workbook = new window.ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  loadTheme(workbook, zipXml);
  COLUMN = columnMetrics(zipXml);
  const sheets = [];
  const pending = [];
  workbook.eachSheet((ws) => {
    if (ws.state && ws.state !== 'visible') return;
    const sheetPath = xmlInfo.sheetPaths.get(ws.name);
    const sheet = fromWorksheet(ws, sheetPath ? zipXml.get(sheetPath) : null, xmlInfo);
    if (sheet) pending.push([sheet, ws, sheetPath]);
  });
  for (const [sheet, ws, sheetPath] of pending) {
    await attachDrawings(sheet, ws, workbook, sheetPath, zipXml);
    if (sheetPath) await attachHeaderImage(sheet, sheetPath, zipXml, ws);
    growToFit(sheet);
    sheets.push(sheet);
  }
  return { name: baseName, sheets };
}
