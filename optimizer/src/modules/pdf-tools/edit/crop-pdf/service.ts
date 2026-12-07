import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { parsePageRanges, uint8ToPdfBlob } from '../../shared/pdfCore';

export interface CropMarginsPct {
  top: number; // 0..45%
  right: number;
  bottom: number;
  left: number;
  rangeExpr?: string;
}

export async function cropPdfPages(
  file: File,
  margins: CropMarginsPct,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento PDF…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const pages = pdfDoc.getPages();
  const total = pages.length;

  const targetPages = margins.rangeExpr?.trim()
    ? parsePageRanges(margins.rangeExpr, total)
    : Array.from({ length: total }, (_, i) => i + 1);
  const targetSet = new Set(targetPages);

  onProgress({ percent: 65, label: `Aplicando recorte a ${targetPages.length} página(s)…` });
  pages.forEach((page, idx) => {
    if (!targetSet.has(idx + 1)) return;
    const { width, height } = page.getSize();
    const x = (margins.left / 100) * width;
    const y = (margins.bottom / 100) * height;
    const newW = Math.max(20, width - ((margins.left + margins.right) / 100) * width);
    const newH = Math.max(20, height - ((margins.top + margins.bottom) / 100) * height);
    page.setCropBox(x, y, newW, newH);
    page.setMediaBox(x, y, newW, newH);
  });

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-recortado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: total,
    summary: `Recorte aplicado a ${targetPages.length} de ${total} página(s).`,
  };
}
