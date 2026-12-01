/**
 * Print settings for each output mode in Chrome, Edge and PDF-XChange Editor,
 * with the setting names exactly as those programs show them.
 */

export const MODES = {
  'sheets-long': { sheets: true, edge: 'long', name: 'صفحتين A3 - حافة طويلة' },
  'sheets-short': { sheets: true, edge: 'short', name: 'صفحتين A3 - حافة قصيرة' },
  'pages-long': { sheets: false, edge: 'long', name: '4 صفحات - حافة طويلة' },
  'pages-short': { sheets: false, edge: 'short', name: '4 صفحات - حافة قصيرة' },
};

export const PROGRAMS = { chrome: 'Chrome', edge: 'Edge', pxc: 'PDF-XChange' };

/** Rows of [what, choose, note?] for one program and mode, in the order the program lists them. */
export function printSettings(program, mode) {
  const { sheets, edge } = MODES[mode];
  const perSheet = sheets ? '1' : '2';
  const flipLower = `Flip on ${edge} edge`;
  const flipTitle = `Flip on ${edge === 'long' ? 'Long' : 'Short'} Edge`;
  const copies = ['Copies — عدد النسخ', '1', 'النسخ موجودة داخل الملف، فلا تزدها هنا.'];

  if (program === 'chrome') {
    return [
      ['Destination — الطابعة', 'طابعتك التي تطبع A3'],
      ['Pages — الصفحات', 'All'],
      copies,
      ['Collate — التجميع', 'مفعّل', 'يظهر الخيار فقط إذا كانت النسخ أكثر من 1.'],
      ['Color — اللون', 'Black and white', 'أو Color إذا أردت طباعة ملونة.'],
      ['Paper size — مقاس الورق', 'A3', 'تحت More settings.'],
      ['Pages per sheet — صفحات في الورقة', perSheet],
      ['Layout — الاتجاه', 'لا يظهر الخيار', 'يضبطه Chrome تلقائياً، والمعاينة تكون ورقة أفقية.'],
      ['Scale — المقياس', 'Fit to printable area'],
      ['Two-sided — الوجهين', `Print on both sides + ${flipLower}`],
    ];
  }

  if (program === 'edge') {
    return [
      ['Printer — الطابعة', 'طابعتك التي تطبع A3'],
      copies,
      ['Collate — التجميع', 'مفعّل', 'يظهر الخيار فقط إذا كانت النسخ أكثر من 1.'],
      sheets
        ? ['Layout — الاتجاه', 'Landscape']
        : ['Layout — الاتجاه', 'Portrait', 'اتركه كذلك: مع صفحتين في الورقة يجعل Edge الورقة أفقية.'],
      ['Pages — الصفحات', 'All'],
      ['Color — اللون', 'Black and white', 'أو Color إذا أردت طباعة ملونة.'],
      ['Print on both sides — الوجهين', `Print on both sides — ${flipLower}`],
      ['Paper size — مقاس الورق', 'A3', 'تحت More settings.'],
      sheets
        ? ['Scale (%) — المقياس', 'Fit to printable area']
        : ['Scale (%) — المقياس', 'لا تغيّره', 'يضبطه Edge تلقائياً مع صفحتين في الورقة.'],
      ['Pages per sheet — صفحات في الورقة', perSheet],
    ];
  }

  return [
    ['Name — الطابعة', 'طابعتك التي تطبع A3'],
    copies,
    ['Collate — التجميع', 'مفعّل', 'لا يؤثر والنسخ 1، ويلزم إذا زدتها.'],
    ['Duplex — الوجهين', flipTitle],
    ['Page Setup… — الورق والاتجاه', 'A3 + Landscape'],
    ['Pages — الصفحات', 'All', 'و Subset على All، وبدون Reverse Order.'],
    ...(sheets
      ? [
          ['Type — المقياس وطريقة الوضع', 'Fit to Printer Margins'],
          ['Pages per sheet — صفحات في الورقة', '1', 'لا تظهر له خانة مع هذا الـ Type: كل صفحة في الملف وجه كامل.'],
          ['Auto-Rotate Page on Paper', 'مفعّل'],
          ['Auto-Center Page on Paper', 'مفعّل'],
          ['Select Paper Size by Document’s Page Size', 'غير مفعّل'],
        ]
      : [
          ['Type — المقياس وطريقة الوضع', 'Multiple Pages per Sheet', 'يصغّر البرنامج الصفحتين لتناسب الورقة تلقائياً.'],
          ['Pages per Sheet — صفحات في الورقة', '2 (2/1)'],
          ['Page Order — ترتيب الصفحات', 'Horizontal'],
          ['Auto-Rotate Page in Cell', 'غير مفعّل'],
          ['Auto-Center Page in Cell', 'مفعّل'],
          ['Show Page Border', 'غير مفعّل'],
        ]),
  ];
}

/** Screenshots (with captions) for one program and mode. */
export function printShots(program, mode) {
  const shot = (name, caption) => ({ src: `img/${name}.webp`, caption });
  if (program === 'chrome') {
    return [shot(`chrome-${mode}`, 'معاينة الطباعة في Chrome بالإعدادات الصحيحة. صُوّرت بملف تجريبي وطابعة تجريبية اسمها A3 Printer (example).')];
  }
  if (program === 'edge') {
    return [shot(`edge-${mode}`, 'معاينة الطباعة في Edge. قائمة الوجهين معروضة بجانب الإعدادات وعليها الاختيار الصحيح. صُوّرت بملف تجريبي وطابعة تجريبية.')];
  }
  return [
    shot(`pxc-${mode}`, 'نافذة الطباعة في PDF-XChange Editor. قائمة Duplex تظهر هنا رمادية لأن جهاز التصوير لا توجد عليه طابعة بوجهين، وتتفعّل مع طابعتك.'),
    shot('pxc-page-setup', 'نافذة Page Setup: المقاس A3 والاتجاه Landscape.'),
  ];
}
