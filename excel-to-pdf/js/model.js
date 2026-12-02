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
        const prev = rawRuns[rawRuns.length - 1];
        if (prev && prev.f.name === f.name && prev.f.sz === f.sz && prev.f.b === f.b && prev.f.i === f.i && prev.f.color === f.color) {
          prev.t += text;
        } else {
          rawRuns.push({ t: text, f });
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

function unquoteFormula(expr) {
  if (expr === undefined || expr === null) return null;
  const s = String(expr).trim();
  if (/^".*"$/.test(s)) return s.slice(1, -1).replace(/""/g, '"');
  const num = Number(s);
  return Number.isNaN(num) ? s : num;
}

function extractRuleText(rule) {
  if (rule.text !== undefined) return String(rule.text);
  const f = String(rule.formulae?.[0] || '');
  const m = /(?:SEARCH|FIND|LEFT|RIGHT)\(\s*"([^"]*)"/i.exec(f) || /"([^"]*)"/.exec(f);
  return m ? m[1] : '';
}

function matchesCfRule(rule, cell, dupSet) {
  const text = cell?.t || '';
  const low = text.toLowerCase();
  const numVal = typeof cell?.raw === 'number' ? cell.raw : cell?.num ? Number(text) : NaN;
  switch (rule.type) {
    case 'containsBlanks': return text.trim() === '';
    case 'notContainsBlanks': return text.trim() !== '';
    case 'containsText': { const q = extractRuleText(rule).toLowerCase(); return !!q && low.includes(q); }
    case 'notContainsText': { const q = extractRuleText(rule).toLowerCase(); return !q || !low.includes(q); }
    case 'beginsWith': { const q = extractRuleText(rule).toLowerCase(); return !!q && low.startsWith(q); }
    case 'endsWith': { const q = extractRuleText(rule).toLowerCase(); return !!q && low.endsWith(q); }
    case 'duplicateValues': return dupSet ? dupSet.has(low) : false;
    case 'uniqueValues': return dupSet ? !dupSet.has(low) && text !== '' : false;
    case 'cellIs': {
      const a = unquoteFormula(rule.formulae?.[0]);
      const b = unquoteFormula(rule.formulae?.[1]);
      const useNum = typeof a === 'number' && !Number.isNaN(numVal);
      const lhs = useNum ? numVal : low;
      const rhs1 = useNum ? a : String(a ?? '').toLowerCase();
      const rhs2 = typeof b === 'number' && useNum ? b : String(b ?? '').toLowerCase();
      switch (rule.operator) {
        case 'equal': return lhs === rhs1;
        case 'notEqual': return lhs !== rhs1;
        case 'greaterThan': return lhs > rhs1;
        case 'lessThan': return lhs < rhs1;
        case 'greaterThanOrEqual': return lhs >= rhs1;
        case 'lessThanOrEqual': return lhs <= rhs1;
        case 'between': return lhs >= Math.min(rhs1, rhs2) && lhs <= Math.max(rhs1, rhs2);
        case 'notBetween': return lhs < Math.min(rhs1, rhs2) || lhs > Math.max(rhs1, rhs2);
        default: return false;
      }
    }
    default: return false;
  }
}

function applyDxfStyle(cell, dxf) {
  if (!dxf) return;
  const fill = fillColorOf(dxf.fill);
  if (fill) cell.fill = fill;
  if (dxf.font) {
    const patchFont = (f) => ({
      ...f,
      b: dxf.font.bold ?? f.b,
      i: dxf.font.italic ?? f.i,
      u: dxf.font.underline !== undefined ? !!dxf.font.underline : f.u,
      s: dxf.font.strike ?? f.s,
      color: colorOf(dxf.font.color) || f.color,
    });
    cell.f = patchFont(cell.f);
    if (cell.runs) cell.runs = cell.runs.map((r) => ({ ...r, f: patchFont(r.f) }));
  }
  if (dxf.border) {
    for (const [k, side] of [['t', 'top'], ['r', 'right'], ['b', 'bottom'], ['l', 'left']]) {
      const e = edgeOf(dxf.border[side]);
      if (e) cell.bd[k] = e;
    }
  }
}

function applyConditionalFormatting(ws, rowsData, maxR, maxC) {
  const cfs = ws.conditionalFormattings;
  if (!cfs || !cfs.length) return { maxR, maxC };
  const entries = [];
  for (const cf of cfs) {
    const ranges = String(cf.ref || '').split(/\s+/).map(parseCellOrRange).filter(Boolean);
    for (const rule of cf.rules || []) {
      if (rule.style) entries.push({ ranges, rule, priority: rule.priority ?? 9999 });
    }
  }
  entries.sort((a, b) => a.priority - b.priority);
  if (!entries.length) return { maxR, maxC };

  const stopped = new Set();
  for (const { ranges, rule } of entries) {
    let dupSet = null;
    if (rule.type === 'duplicateValues' || rule.type === 'uniqueValues') {
      const counts = new Map();
      for (const rg of ranges) {
        for (let r = rg.r1; r <= Math.min(rg.r2, maxR); r++) {
          for (let c = rg.c1; c <= Math.min(rg.c2, maxC); c++) {
            const val = (rowsData[r]?.[c]?.t || '').toLowerCase();
            if (val) counts.set(val, (counts.get(val) || 0) + 1);
          }
        }
      }
      dupSet = new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k));
    }
    for (const rg of ranges) {
      const rEnd = Math.min(rg.r2, Math.max(maxR, 0));
      const cEnd = Math.min(rg.c2, Math.max(maxC, 0));
      for (let r = rg.r1; r <= rEnd; r++) {
        for (let c = rg.c1; c <= cEnd; c++) {
          const key = `${r},${c}`;
          if (stopped.has(key)) continue;
          const cell = rowsData[r]?.[c];
          if (!cell) continue;
          if (matchesCfRule(rule, cell, dupSet)) {
            applyDxfStyle(cell, rule.style);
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
        const mapped = runs.map((run, idx) => ({ t: run.text, f: runFont(style.f, run.font, szOverride?.runSz?.[idx]) }));
        style.f = mapped[0].f;
        if (mapped.length > 1 || mapped[0].f.vert) style.runs = mapped;
      }
      if (!text && !style.fill && !hasBorder(style)) return;
      cells[c] = { t: text, num, raw, ...style };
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
  const sheet = { name: ws.name, rtl, nR: maxR + 1, nC: maxC + 1, colW, rowH, rows, merges, defaultRowH: ((ws.properties?.defaultRowHeight || 15) * 4) / 3, defaultColW: Math.round(defaultColWidth * 7 + 5), images: [], charts: [], shapes: [], titles: null, breaks: new Set(), offR: 0, offC: 0 };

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

/** The part of a chart that matters for a printout: kind, categories, series values and colours. */
function parseChartXml(xml) {
  if (!xml || typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const area = doc.getElementsByTagNameNS('*', 'plotArea')[0];
  if (!area) return null;
  const group = [...area.children].find((el) => /^(bar|pie|doughnut|line)Chart$/.test(el.localName));
  if (!group) return null;
  const kind = group.localName.replace('Chart', '');
  const dir = childByLocal(group, 'barDir')?.getAttribute('val') || 'col';
  const series = [];
  let cats = null;
  for (const ser of childrenByLocal(group, 'ser')) {
    const name = chartPoints(ser.getElementsByTagNameNS('*', 'strCache')[0]).vals[0] || '';
    const catEl = childByLocal(ser, 'cat');
    if (catEl && !cats) {
      const cache = catEl.getElementsByTagNameNS('*', 'strCache')[0] || catEl.getElementsByTagNameNS('*', 'numCache')[0];
      cats = chartPoints(cache);
    }
    const valEl = childByLocal(ser, 'val');
    const vals = chartPoints(valEl && valEl.getElementsByTagNameNS('*', 'numCache')[0]);
    const points = [];
    for (const dPt of childrenByLocal(ser, 'dPt')) points[+childByLocal(dPt, 'idx').getAttribute('val')] = chartColor(childByLocal(dPt, 'spPr'));
    series.push({ name: String(name).trim(), color: chartColor(childByLocal(ser, 'spPr')), points, vals: vals.vals.map((v) => (v === undefined || v === '' ? null : +v)), count: vals.count, format: vals.format });
  }
  if (!series.length) return null;
  const serLabels = childrenByLocal(group, 'ser').map((s) => childByLocal(s, 'dLbls')).find(Boolean) || childByLocal(group, 'dLbls');
  const flag = (name) => !!serLabels && childByLocal(serLabels, name)?.getAttribute('val') === '1';
  const legend = childByLocal(doc.getElementsByTagNameNS('*', 'chart')[0], 'legend');
  const space = doc.documentElement;
  const spPr = childByLocal(space, 'spPr');
  return {
    kind,
    dir,
    cats: cats ? cats.vals.map((v) => String(v ?? '').trim()) : [],
    catCount: cats ? cats.count : 0,
    series,
    hole: +(childByLocal(group, 'holeSize')?.getAttribute('val') || 50) / 100,
    gap: +(childByLocal(group, 'gapWidth')?.getAttribute('val') || 150) / 100,
    overlap: +(childByLocal(group, 'overlap')?.getAttribute('val') || 0) / 100,
    showVal: flag('showVal'),
    showPercent: flag('showPercent'),
    legend: legend ? childByLocal(legend, 'legendPos')?.getAttribute('val') || 'r' : null,
    bg: chartColor(spPr) || '#ffffff',
    border: spPr && childByLocal(spPr, 'ln') ? chartColor(childByLocal(spPr, 'ln')) : null,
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
