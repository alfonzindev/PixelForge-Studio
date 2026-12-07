import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export async function removePdfPages(
  file: File,
  pagesToRemove: number[],
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento…' });
  const srcDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const total = srcDoc.getPageCount();
  const removeSet = new Set(pagesToRemove);
  const keptIndices: number[] = [];

  for (let i = 1; i <= total; i++) {
    if (!removeSet.has(i)) keptIndices.push(i - 1);
  }
  if (keptIndices.length === 0) {
    throw new Error('No puedes eliminar todas las páginas del documento.');
  }

  onProgress({ percent: 65, label: 'Reconstruyendo PDF sin las páginas eliminadas…' });
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, keptIndices);
  copied.forEach((p) => outDoc.addPage(p));
  const bytes = await outDoc.save({ useObjectStreams: true });

  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}-sin-paginas.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: outDoc.getPageCount(),
    summary: `Se eliminaron ${pagesToRemove.length} página(s). El PDF final conserva ${outDoc.getPageCount()} página(s).`,
  };
}
