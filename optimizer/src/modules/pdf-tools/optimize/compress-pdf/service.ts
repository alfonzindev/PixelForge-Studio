import { PDFDocument } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
  uint8ToPdfBlob,
} from '../../shared/pdfCore';

export type CompressionMode = 'structural' | 'balanced' | 'extreme';

export async function compressPdfFile(
  file: File,
  mode: CompressionMode,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  const baseName = file.name.replace(/\.pdf$/i, '');

  if (mode === 'structural') {
    onProgress({ percent: 30, label: 'Reempaquetando estructura interna y flujos de objetos…' });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const srcDoc = await PDFDocument.load(bytes);
    const cleanDoc = await PDFDocument.create();
    const copied = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    copied.forEach((p) => cleanDoc.addPage(p));
    cleanDoc.setProducer('PixelForge Studio');
    cleanDoc.setCreator('PixelForge Studio');

    onProgress({ percent: 85, label: 'Guardando con object streams comprimidos…' });
    const outBytes = await cleanDoc.save({ useObjectStreams: true, objectsPerTick: 50 });
    const blob = uint8ToPdfBlob(outBytes);
    onProgress({ percent: 100, label: 'Completado' });

    const warnings: string[] = [];
    if (blob.size >= file.size) {
      warnings.push(
        'Este PDF ya estaba optimizado estructuralmente. Para una reducción mayor de imágenes incrustadas, usa el modo Equilibrado o Máxima compresión.'
      );
    }

    return {
      blob,
      filename: `${baseName}-optimizado.pdf`,
      format: 'application/pdf',
      originalSize: file.size,
      pageCount: cleanDoc.getPageCount(),
      summary: 'Optimización estructural sin pérdida (conserva texto seleccionable y vectores).',
      warnings,
    };
  }

  // Rasterized JPEG recompression (balanced / extreme)
  const scale = mode === 'extreme' ? 1.05 : 1.45;
  const quality = mode === 'extreme' ? 0.56 : 0.76;

  onProgress({ percent: 5, label: 'Analizando páginas con PDF.js…' });
  const pdfJsDoc = await loadPdfJsDocument(file);
  const outDoc = await PDFDocument.create();
  const total = pdfJsDoc.numPages;

  try {
    for (let p = 1; p <= total; p++) {
      if (cancelToken.cancelled) throw new Error('Compresión cancelada por el usuario.');
      onProgress({
        percent: Math.round(10 + ((p - 0.5) / total) * 80),
        label: `Recomprimiendo página ${p} de ${total}…`,
      });

      const page = await pdfJsDoc.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const canvas = await renderPdfPageToCanvas(pdfJsDoc, p, scale);
      const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await outDoc.embedJpg(jpgBytes);

      const newPage = outDoc.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(embedded, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });
    }
  } finally {
    await pdfJsDoc.destroy();
  }

  onProgress({ percent: 95, label: 'Ensamblando PDF comprimido…' });
  const outBytes = await outDoc.save({ useObjectStreams: true });
  const blob = uint8ToPdfBlob(outBytes);
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob,
    filename: `${baseName}-comprimido.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: outDoc.getPageCount(),
    summary: `Compresión rasterizada (${mode === 'extreme' ? 'Máxima' : 'Equilibrada'}) aplicada a ${total} página(s).`,
    warnings: [
      'El modo rasterizado recompone cada página como imagen JPEG optimizada; el texto dejará de ser seleccionable (puedes aplicar OCR después si lo necesitas).',
    ],
  };
}
