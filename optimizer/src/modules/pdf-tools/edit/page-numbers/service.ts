import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';

export interface PageNumberOptions {
  position: PageNumberPosition;
  template: string; // e.g. "Página {n} de {total}"
  startPage: number;
  startNumber: number;
  fontSize: number;
  margin: number;
}

export async function addPdfPageNumbers(
  file: File,
  options: PageNumberOptions,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const total = pages.length;

  onProgress({ percent: 65, label: `Numerando ${total} página(s)…` });
  pages.forEach((page, idx) => {
    const pageNum = idx + 1;
    if (pageNum < options.startPage) return;

    const displayNum = options.startNumber + (pageNum - options.startPage);
    const label = sanitizeWinAnsi(
      options.template.replace(/\{n\}/g, String(displayNum)).replace(/\{total\}/g, String(total))
    );

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);

    let x = width / 2 - textWidth / 2;
    if (options.position.endsWith('left')) x = options.margin;
    if (options.position.endsWith('right')) x = width - options.margin - textWidth;

    const y = options.position.startsWith('top')
      ? height - options.margin - options.fontSize
      : options.margin;

    page.drawText(label, {
      x: Math.max(8, x),
      y: Math.max(8, y),
      size: options.fontSize,
      font,
      color: rgb(0.22, 0.27, 0.35),
    });
  });

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-numerado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: total,
    summary: `Numeración añadida desde la página ${options.startPage} (${total} páginas totales).`,
  };
}
