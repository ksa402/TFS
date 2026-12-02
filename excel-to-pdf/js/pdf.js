/** Minimal PDF writer: one JPEG image per page, page size in points. No dependencies. */

const encoder = new TextEncoder();

export class PdfBuilder {
  constructor() {
    this.pages = [];
  }

  /** @param {Uint8Array} jpeg  @param {number} px  image size in pixels  @param {number} wPt  page size in points */
  addPage(jpeg, widthPx, heightPx, widthPt, heightPt) {
    this.pages.push({ jpeg, widthPx, heightPx, widthPt, heightPt });
  }

  build() {
    const parts = [];
    const offsets = [];
    let length = 0;
    const push = (data) => {
      const bytes = typeof data === 'string' ? encoder.encode(data) : data;
      parts.push(bytes);
      length += bytes.length;
    };
    const object = (id, body) => {
      offsets[id] = length;
      push(`${id} 0 obj\n`);
      push(body);
      push('\nendobj\n');
    };

    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const count = this.pages.length;
    object(1, '<< /Type /Catalog /Pages 2 0 R >>');
    object(2, `<< /Type /Pages /Kids [${this.pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${count} >>`);
    this.pages.forEach((page, i) => {
      const pageId = 3 + i * 3;
      const content = `q ${page.widthPt.toFixed(2)} 0 0 ${page.heightPt.toFixed(2)} 0 0 cm /Im0 Do Q`;
      object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.widthPt.toFixed(2)} ${page.heightPt.toFixed(2)}] /Resources << /XObject << /Im0 ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`);
      object(pageId + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      offsets[pageId + 2] = length;
      push(`${pageId + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`);
      push(page.jpeg);
      push('\nendstream\nendobj\n');
    });

    const total = 3 + count * 3;
    const xref = length;
    push(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for (let id = 1; id < total; id++) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }
}
