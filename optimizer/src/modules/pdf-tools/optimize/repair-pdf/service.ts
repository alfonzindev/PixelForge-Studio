import { PDFDocument } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
  uint8ToPdfBlob,
} from '../../shared/pdfCore';

export async function repairPdfFile(
  file: File,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  const baseName = file.name.replace(/\.pdf$/i, '');
  const rawBytes = new Uint8Array(await file.arrayBuffer());

  // Attempt 1: Tolerant structural parse & clean xref rebuild with pdf-lib
  onProgress({ percent: 20, label: 'Analizando tabla de referencias cruzadas (xref) y objetos…' });
  try {
    const tolerantDoc = await PDFDocument.load(rawBytes, {
      ignoreEncryption: true,
      throwOnInvalidObject: false,
      updateMetadata: false,
    });
    const pageCount = tolerantDoc.getPageCount();
    if (pageCount > 0) {
      onProgress({ percent: 65, label: `Reconstruyendo ${pageCount} página(s) en un contenedor PDF limpio…` });
      const rebuilt = await PDFDocument.create();
      const copied = await rebuilt.copyPages(tolerantDoc, tolerantDoc.getPageIndices());
      copied.forEach((p) => rebuilt.addPage(p));
      rebuilt.setCreator('PixelForge Studio — Reparador PDF');
      const outBytes = await rebuilt.save({ useObjectStreams: true });
      onProgress({ percent: 100, label: 'Completado' });
      return {
        blob: uint8ToPdfBlob(outBytes),
        filename: `${baseName}-reparado.pdf`,
        format: 'application/pdf',
        originalSize: file.size,
        pageCount: rebuilt.getPageCount(),
        summary: `Reconstrucción estructural exitosa: se regeneró la tabla xref y el árbol de páginas (${pageCount} páginas) preservando contenido vectorial y texto.`,
      };
    }
  } catch {
    // Fallback to PDF.js tolerant visual recovery
  }

  // Attempt 2: Tolerant PDF.js visual page recovery
  onProgress({ percent: 30, label: 'Estructura severamente dañada; intentando recuperación visual con PDF.js…' });
  const pdfJsDoc = await loadPdfJsDocument(rawBytes);
  const outDoc = await PDFDocument.create();
  const total = pdfJsDoc.numPages;
  let recovered = 0;
  const warnings: string[] = [
    'La estructura interna original estaba dañada; se recuperaron las páginas legibles renderizándolas en un PDF nuevo.',
  ];

  try {
    for (let p = 1; p <= total; p++) {
      if (cancelToken.cancelled) throw new Error('Reparación cancelada por el usuario.');
      onProgress({
        percent: Math.round(35 + (p / total) * 58),
        label: `Recuperando página ${p} de ${total}…`,
      });
      try {
        const page = await pdfJsDoc.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const canvas = await renderPdfPageToCanvas(pdfJsDoc, p, 1.8);
        const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.9);
        const embedded = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
        const outPage = outDoc.addPage([vp.width, vp.height]);
        outPage.drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
        recovered++;
      } catch {
        warnings.push(`La página ${p} presentó corrupción irrecuperable y fue omitida.`);
      }
    }
  } finally {
    await pdfJsDoc.destroy();
  }

  if (recovered === 0) {
    throw new Error('No fue posible recuperar páginas legibles de este archivo.');
  }

  const outBytes = await outDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-recuperado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: recovered,
    summary: `Se recuperaron ${recovered} de ${total} página(s) en un nuevo PDF válido.`,
    warnings,
  };
}
