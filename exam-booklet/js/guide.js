/**
 * Print settings for each output mode in Chrome, Edge and PDF-XChange Editor.
 * The setting names are exactly as those programs show them (English); the explanation beside them
 * follows the page language (see assets/locales/exam-booklet.js).
 */

export const MODES = {
  'sheets-long': { sheets: true, edge: 'long', nameKey: 'modeSheetsLong' },
  'sheets-short': { sheets: true, edge: 'short', nameKey: 'modeSheetsShort' },
  'pages-long': { sheets: false, edge: 'long', nameKey: 'modePagesLong' },
  'pages-short': { sheets: false, edge: 'short', nameKey: 'modePagesShort' },
};

export const modeName = (mode) => TFS.t(MODES[mode].nameKey);

export const PROGRAMS = { chrome: 'Chrome', edge: 'Edge', pxc: 'PDF-XChange' };

/**
 * Rows for one program and mode, in the order the program lists them:
 * { term, gloss?, value, note? }. The value is shown as the program shows it, or as a sentence.
 */
export function printSettings(program, mode) {
  const t = (key) => TFS.t(key);
  const { sheets, edge } = MODES[mode];
  const perSheet = sheets ? '1' : '2';
  const flipLower = `Flip on ${edge} edge`;
  const flipTitle = `Flip on ${edge === 'long' ? 'Long' : 'Short'} Edge`;
  const row = (term, gloss, value, note) => ({ term, gloss: gloss && t(gloss), value, note: note && t(note) });
  const printer = (term) => row(term, 'gPrinter', t('vPrinter'));
  const copies = row('Copies', 'gCopies', '1', 'nCopies');

  if (program === 'chrome') {
    return [
      printer('Destination'),
      row('Pages', 'gPages', 'All'),
      copies,
      row('Collate', 'gCollate', t('vOn'), 'nCollateShown'),
      row('Color', 'gColor', 'Black and white', 'nColor'),
      row('Paper size', 'gPaper', 'A3', 'nMore'),
      row('Pages per sheet', 'gPerSheet', perSheet),
      row('Layout', 'gLayout', t('vNoOption'), 'nChromeLayout'),
      row('Scale', 'gScale', 'Fit to printable area'),
      row('Two-sided', 'gTwoSided', `Print on both sides + ${flipLower}`),
    ];
  }

  if (program === 'edge') {
    return [
      printer('Printer'),
      copies,
      row('Collate', 'gCollate', t('vOn'), 'nCollateShown'),
      sheets ? row('Layout', 'gLayout', 'Landscape') : row('Layout', 'gLayout', 'Portrait', 'nEdgePortrait'),
      row('Pages', 'gPages', 'All'),
      row('Color', 'gColor', 'Black and white', 'nColor'),
      row('Print on both sides', 'gTwoSided', `Print on both sides — ${flipLower}`),
      row('Paper size', 'gPaper', 'A3', 'nMore'),
      sheets ? row('Scale (%)', 'gScale', 'Fit to printable area') : row('Scale (%)', 'gScale', t('vLeave'), 'nEdgeScale'),
      row('Pages per sheet', 'gPerSheet', perSheet),
    ];
  }

  return [
    printer('Name'),
    copies,
    row('Collate', 'gCollate', t('vOn'), 'nPxcCollate'),
    row('Duplex', 'gTwoSided', flipTitle),
    row('Page Setup…', 'gSetup', 'A3 + Landscape'),
    row('Pages', 'gPages', 'All', 'nPxcPages'),
    ...(sheets
      ? [
          row('Type', 'gType', 'Fit to Printer Margins'),
          row('Pages per sheet', 'gPerSheet', '1', 'nPxcPerSheet'),
          row('Auto-Rotate Page on Paper', null, t('vOn')),
          row('Auto-Center Page on Paper', null, t('vOn')),
          row('Select Paper Size by Document’s Page Size', null, t('vOff')),
        ]
      : [
          row('Type', 'gType', 'Multiple Pages per Sheet', 'nPxcMulti'),
          row('Pages per Sheet', 'gPerSheet', '2 (2/1)'),
          row('Page Order', 'gOrder', 'Horizontal'),
          row('Auto-Rotate Page in Cell', null, t('vOff')),
          row('Auto-Center Page in Cell', null, t('vOn')),
          row('Show Page Border', null, t('vOff')),
        ]),
  ];
}

/** Screenshots (with captions) for one program and mode. */
export function printShots(program, mode) {
  const shot = (name, caption) => ({ src: `img/${name}.webp`, caption: TFS.t(caption) });
  if (program === 'chrome') return [shot(`chrome-${mode}`, 'capChrome')];
  if (program === 'edge') return [shot(`edge-${mode}`, 'capEdge')];
  return [shot(`pxc-${mode}`, 'capPxc'), shot('pxc-page-setup', 'capSetup')];
}
