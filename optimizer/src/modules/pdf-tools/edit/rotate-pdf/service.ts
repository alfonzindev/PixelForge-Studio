import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export async function rotatePdfPages(
  file: File,
  rotationsByPage: Record<number, number>,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const pages = pdfDoc.getPages();

  onProgress({ percent: 65, label: 'Aplicando rotaciones de página…' });
  pages.forEach((page, idx) => {
    const extra = rotationsByPage[idx + 1] ?? 0;
    if (extra !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + extra) % 360));
    }
  });

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-rotado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Rotación aplicada correctamente a ${pages.length} página(s).`,
  };
}
