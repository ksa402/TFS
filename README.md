# TFS: Tools for Print Shops

Browser tools and small local apps for copy and print centres: preparing documents, pricing jobs, and publishing a catalog of study materials.

**Live site:** https://ksa402.github.io/TFS/

> **بالعربية:** مجموعة أدوات لمراكز النسخ والطباعة: تجهيز الملفات، وحساب أسعار الطباعة، ومنصة لعرض المذكرات والكتب.

## What is inside

### Web tools (no installation)

| Tool | What it does |
| --- | --- |
| [Free cutter](https://ksa402.github.io/TFS/tools/free-cutter.html) | Cut a free-form shape out of an image |
| [Invert colors](https://ksa402.github.io/TFS/tools/invert-colors.html) | Invert image colors and download the results as a ZIP |
| [Booklet maker](https://ksa402.github.io/TFS/tools/exams-a4-to-a3.html) | Arrange A4 exam pages into an A3 booklet |
| [Print price calculator](https://ksa402.github.io/TFS/tools/print-price-calculator.html) | Calculate printing and copying prices |
| [Audio player](https://ksa402.github.io/TFS/tools/audio-player.html) | Add, organise and play audio files |

### Apps

| Folder | What it is | Details |
| --- | --- | --- |
| [`exam-print/`](exam-print) | Browser tool: a 3 or 4 page exam PDF to a folded A3 booklet, with page numbers, edge frame, copies and print settings | [README](exam-print/README.md) |
| [`catalog/`](catalog) | Catalog of study materials and books with an admin page and Google Drive sync | [README](catalog/README.md) |
| [`excel-to-pdf/`](excel-to-pdf) | Local Flask app that converts Excel and CSV files to A4 PDF (Windows with Microsoft Excel) | [README](excel-to-pdf/README.md) |
| [`pdf-rasterizer/`](pdf-rasterizer) | Local Flask app that turns PDF pages into images and rebuilds the PDF | [README](pdf-rasterizer/README.md) |
| [`family-feud/`](family-feud) | Arabic Family Feud party game that runs in the browser | [README](family-feud/README.md) |

## Project structure

```text
TFS/
├── index.html        # Home page (GitHub Pages entry point)
├── assets/           # Site icon
├── tools/            # Stand-alone web tools
├── exam-print/       # Exam print preparation (booklet, numbering, print settings)
├── catalog/          # Study materials catalog
├── excel-to-pdf/     # Local Excel to PDF converter (Python)
├── pdf-rasterizer/   # Local PDF rasterizer (Python)
├── family-feud/      # Browser game
└── list-main/        # Redirects from the old catalog address
```

Some pages were renamed. Small redirect pages remain at the old addresses so saved links keep working.

## Running locally

- **Web tools and catalog:** serve the folder with any static server, for example `python -m http.server`, then open the address it prints.
- **Excel to PDF:** double-click `excel-to-pdf/run.bat`.
- **PDF rasterizer:** run `pip install -r pdf-rasterizer/requirements.txt`, then `pdf-rasterizer/run.bat`.
