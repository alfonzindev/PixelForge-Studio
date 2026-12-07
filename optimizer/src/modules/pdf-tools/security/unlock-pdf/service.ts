import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
  uint8ToPdfBlob,
} from '../../shared/pdfCore';

export async function unlockPdfFile(
  file: File,
  password: string,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  if (!password.trim()) {
    throw new Error('Ingresa la contraseña autorizada del documento para desbloquearlo.');
  }

  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const baseName = file.name.replace(/\.pdf$/i, '');

  onProgress({ percent: 25, label: 'Verificando contraseña y descifrando localmente…' });
  try {
    const srcDoc = await PDFDocument.load(rawBytes, { password });
    const unlocked = await PDFDocument.create();
    const copied = await unlocked.copyPages(srcDoc, srcDoc.getPageIndices());
    copied.forEach((p) => unlocked.addPage(p));
    onProgress({ percent: 85, label: 'Guardando copia sin protección…' });
    const outBytes = await unlocked.save({ useObjectStreams: true });
    onProgress({ percent: 100, label: 'Completado' });
    return {
      blob: uint8ToPdfBlob(outBytes),
      filename: `${baseName}-desbloqueado.pdf`,
      format: 'application/pdf',
      originalSize: file.size,
      pageCount: unlocked.getPageCount(),
      summary: `PDF descifrado sin pérdida conservando texto seleccionable y estructura (${unlocked.getPageCount()} páginas).`,
    };
  } catch (err) {
    // Fallback via PDF.js if encrypted with a cipher variant unsupported by pdf-lib's loader
    onProgress({ percent: 40, label: 'Intentando descifrado autorizado con PDF.js…' });
    try {
      const pdfJsDoc = await loadPdfJsDocument(rawBytes, password);
      const outDoc = await PDFDocument.create();
      const total = pdfJsDoc.numPages;
      try {
        for (let p = 1; p <= total; p++) {
          onProgress({
            percent: Math.round(45 + (p / total) * 48),
            label: `Reconstruyendo página ${p} de ${total}…`,
          });
          const page = await pdfJsDoc.getPage(p);
          const vp = page.getViewport({ scale: 1 });
          const canvas = await renderPdfPageToCanvas(pdfJsDoc, p, 2);
          const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
          const embedded = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          const outPage = outDoc.addPage([vp.width, vp.height]);
          outPage.drawImage(embedded, { x: 0, y: 0, width: vp.width, height: vp.height });
        }
      } finally {
        await pdfJsDoc.destroy();
      }
      const outBytes = await outDoc.save({ useObjectStreams: true });
      onProgress({ percent: 100, label: 'Completado' });
      return {
        blob: uint8ToPdfBlob(outBytes),
        filename: `${baseName}-desbloqueado.pdf`,
        format: 'application/pdf',
        originalSize: file.size,
        pageCount: total,
        summary: `PDF desbloqueado mediante PDF.js (${total} páginas).`,
        warnings: [
          'El cifrado original requirió reconstrucción visual vía PDF.js para generar una copia abierta.',
        ],
      };
    } catch {
      const detail = err instanceof Error ? err.message : '';
      throw new Error(
        `No se pudo abrir el PDF con la contraseña proporcionada. Verifica que la clave sea correcta.${
          detail ? ` (${detail})` : ''
        }`
      );
    }
  }
}
