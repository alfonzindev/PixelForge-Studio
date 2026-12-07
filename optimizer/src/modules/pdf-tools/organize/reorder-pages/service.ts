import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export async function reorderPdfPages(
  file: File,
  newOrderOneBased: number[],
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 30, label: 'Cargando documento original…' });
  const srcDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const outDoc = await PDFDocument.create();

  onProgress({ percent: 70, label: 'Aplicando nuevo orden de páginas…' });
  const copied = await outDoc.copyPages(
    srcDoc,
    newOrderOneBased.map((p) => p - 1)
  );
  copied.forEach((p) => outDoc.addPage(p));

  const bytes = await outDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}-ordenado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: outDoc.getPageCount(),
    summary: `Nuevo orden aplicado a ${outDoc.getPageCount()} páginas.`,
  };
}
