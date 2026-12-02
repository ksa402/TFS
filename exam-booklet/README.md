# Exam booklet (تجهيز الاختبار للطباعة)

Turns a 3 or 4 page exam PDF into a folded Arabic A3 booklet, entirely in the browser:
a blank 4th page, Arabic (right-to-left) or English (left-to-right) booklets, optional page
numbers, a thin black edge frame, several
copies in one file, four outputs (merged A3 or four A4 pages, flip on long or short edge)
and print settings with screenshots for Chrome, Edge and PDF-XChange.

- `py/exam_print.py` composes the PDF with pypdf in Pyodide (loaded from jsDelivr on first use).
  Pages stay vector. `LAYOUTS` there is the only place for page order and rotation.
- `vendor/pypdf/`: pypdf 5.9.0 (BSD-3-Clause, see its `LICENSE`).
- `img/`: screenshots made with a demo file. Never put a real exam in them or in the repository.
- Needs a web server (GitHub Pages or `python -m http.server`), not `file://`.
