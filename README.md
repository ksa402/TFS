# TFS: Tools for Print Shops

Browser tools and small local apps for copy and print centres: preparing documents, pricing jobs, and publishing a library of study materials.

**Live site:** https://ksa402.github.io/TFS/

> **بالعربية:** مجموعة أدوات لمراكز النسخ والطباعة: تجهيز الملفات، وحساب أسعار الطباعة، ومكتبة للمذكرات والكتب.

All pages share one design and are available in **Arabic, English, Hindi, Bengali and Urdu**. The language and the light or dark theme are chosen from the footer of each page and remembered in the browser.

## What is inside

### Web tools (no installation)

| Tool | What it does |
| --- | --- |
| [Exam booklet](https://ksa402.github.io/TFS/exam-booklet/) | Turn a 3 or 4 page exam PDF into a folded A3 booklet, with page numbers, copies and print settings |
| [Price calculator](https://ksa402.github.io/TFS/price-calculator/) | Calculate printing and copying prices |
| [Library](https://ksa402.github.io/TFS/catalog/) | Browse and download study notes and books, with an admin page and Google Drive sync |
| [Color inverter](https://ksa402.github.io/TFS/color-inverter/) | Invert image colors and download the results as a ZIP |
| [Excel to PDF](https://ksa402.github.io/TFS/excel-to-pdf/) | Turn an Excel file into a PDF: fit to width, height or one page, A4 or A3, portrait or landscape. Close to Excel's own output, but drawn as images |
| [PDF Rasterizer](https://ksa402.github.io/TFS/pdf-rasterizer/) | Flatten PDF pages into images and rebuild a print-safe PDF, JPEG or lossless PNG, all in the browser |
| [Invoices](https://alnasikh-invoices.web.app/) | Create and print invoices (separate site, opens in a new tab) |

### Computer apps (Python, Windows)

The Python versions stay in this repository and are the exact, most capable versions. Each is also published as a zip in [Releases](https://github.com/ksa402/TFS/releases).

| Folder | What it is |
| --- | --- |
| [`excel-to-pdf/app.py`](excel-to-pdf) | Uses Microsoft Excel itself (Windows), so the PDF matches what Excel prints |
| [`pdf-rasterizer/app.py`](pdf-rasterizer) | Fast multi-core flattening of very large PDF files (PyMuPDF) |

## Project structure

```text
TFS/
├── index.html          # Home page (GitHub Pages entry point)
├── assets/
│   ├── css/base.css    # Shared design: colors, type, components
│   ├── js/shell.js     # Shared language, theme and footer
│   ├── locales/        # Translations, one file per page
│   └── img/            # Icons
├── exam-booklet/       # Exam booklet maker (see its README)
├── price-calculator/
├── catalog/            # Library of notes and books (+ admin page)
├── color-inverter/
├── excel-to-pdf/       # Excel to PDF (web page; app.py is the older local version)
├── pdf-rasterizer/     # PDF rasterizer (index.html = web page; app.py = Python version)
├── tools/, list-main/, exam-print/   # Redirect pages for old addresses
└── README.md
```

Pages were renamed to match what they do. Small redirect pages stay at the old addresses so saved links keep working.

## Adding a language or a page

- Each page loads `assets/js/shell.js` and its own `assets/locales/<page>.js`. Strings are added with `TFS.add({ en: {...}, ar: {...}, hi: {...}, bn: {...}, ur: {...} })`.
- In HTML, `data-i18n="key"` translates text and `data-i18n-attr="placeholder:key"` translates attributes. In scripts, use `TFS.t('key', { name: value })` and redraw inside `TFS.onLang(...)`.
- Translations were written for clarity and are worth a review by native speakers.

## Running locally

- **Web tools:** serve the folder with any static server, for example `python -m http.server`, then open the address it prints.
- **Excel to PDF (Python):** double-click `excel-to-pdf/run.bat`.
- **PDF rasterizer (Python):** run `pip install -r pdf-rasterizer/requirements.txt`, then `pdf-rasterizer/run.bat`.
