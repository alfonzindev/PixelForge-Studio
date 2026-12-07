import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export async function extractPdfPages(
  file: File,
  selectedPages: number[],
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  if (selectedPages.length === 0) {
    throw new Error('Selecciona al menos una página para extraer.');
  }

  onProgress({ percent: 25, label: 'Cargando documento original…' });
  const srcBytes = new Uint8Array(await file.arrayBuffer());
  const srcDoc = await PDFDocument.load(srcBytes);
  const outDoc = await PDFDocument.create();

  onProgress({ percent: 60, label: `Extrayendo ${selectedPages.length} página(s)…` });
  const copied = await outDoc.copyPages(
    srcDoc,
    selectedPages.map((p) => p - 1)
  );
  copied.forEach((p) => outDoc.addPage(p));

  const bytes = await outDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}-extraidas.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: outDoc.getPageCount(),
    summary: `Se extrajeron ${selectedPages.length} página(s): ${selectedPages.join(', ')}.`,
  };
}
