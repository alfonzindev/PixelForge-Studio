import { PDFDocument } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export async function mergePdfFiles(
  files: File[],
  outputFilename: string,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  if (files.length < 2) {
    throw new Error('Selecciona al menos 2 archivos PDF para unir.');
  }

  const merged = await PDFDocument.create();
  let totalOriginalSize = 0;

  for (let i = 0; i < files.length; i++) {
    if (cancelToken.cancelled) throw new Error('Operación cancelada por el usuario.');
    const file = files[i];
    totalOriginalSize += file.size;
    onProgress({
      percent: Math.round(((i + 0.3) / files.length) * 90),
      label: `Leyendo ${file.name} (${i + 1}/${files.length})…`,
    });

    const bytes = new Uint8Array(await file.arrayBuffer());
    const src = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    copied.forEach((p) => merged.addPage(p));
  }

  if (cancelToken.cancelled) throw new Error('Operación cancelada por el usuario.');
  onProgress({ percent: 95, label: 'Generando PDF unificado…' });

  const outBytes = await merged.save({ useObjectStreams: true });
  const blob = uint8ToPdfBlob(outBytes);
  const cleanName = outputFilename.trim().toLowerCase().endsWith('.pdf')
    ? outputFilename.trim()
    : `${outputFilename.trim() || 'pixelforge-unido'}.pdf`;

  onProgress({ percent: 100, label: 'Completado' });
  return {
    blob,
    filename: cleanName,
    format: 'application/pdf',
    originalSize: totalOriginalSize,
    pageCount: merged.getPageCount(),
    summary: `Se unieron ${files.length} documentos en un único PDF de ${merged.getPageCount()} páginas.`,
  };
}
