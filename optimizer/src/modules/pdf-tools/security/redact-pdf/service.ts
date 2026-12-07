import { PDFDocument } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
  uint8ToPdfBlob,
} from '../../shared/pdfCore';

export interface RedactionBox {
  id: string;
  page: number; // 1-based
  xPct: number; // 0..100 from left
  yPct: number; // 0..100 from top
  wPct: number; // 0..100
  hPct: number; // 0..100
}

/**
 * TRUE DESTRUCTIVE REDACTION:
 * Instead of merely drawing a black rectangle on top of selectable text (which leaves
 * sensitive data extractable underneath), every page containing redaction regions is
 * rasterized at high resolution, permanently overwritten with solid black pixels in the
 * bitmap buffer, and rebuilt into a fresh PDF page with zero underlying text/vectors.
 * Document metadata is also stripped to prevent hidden leaks.
 */
export async function applyTruePdfRedaction(
  file: File,
  boxes: RedactionBox[],
  stripMetadata: boolean,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  if (boxes.length === 0) {
    throw new Error('Dibuja al menos un área de censura sobre el documento.');
  }

  onProgress({ percent: 10, label: 'Analizando páginas con zonas de censura…' });
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const srcPdfLib = await PDFDocument.load(rawBytes);
  const pdfJsDoc = await loadPdfJsDocument(rawBytes);
  const outDoc = await PDFDocument.create();

  const total = srcPdfLib.getPageCount();
  const redactedPages = new Set(boxes.map((b) => b.page));

  try {
    for (let p = 1; p <= total; p++) {
      if (cancelToken.cancelled) throw new Error('Censura cancelada por el usuario.');
      onProgress({
        percent: Math.round(12 + (p / total) * 80),
        label: redactedPages.has(p)
          ? `Eliminando permanentemente contenido en página ${p} de ${total}…`
          : `Copiando página intacta ${p} de ${total}…`,
      });

      if (!redactedPages.has(p)) {
        const [copied] = await outDoc.copyPages(srcPdfLib, [p - 1]);
        outDoc.addPage(copied);
        continue;
      }

      // Render page to high-DPI canvas, burn solid black directly onto pixel buffer
      const jsPage = await pdfJsDoc.getPage(p);
      const baseVp = jsPage.getViewport({ scale: 1 });
      const canvas = await renderPdfPageToCanvas(pdfJsDoc, p, 2.4);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo inicializar el lienzo de redacción.');

      ctx.fillStyle = '#000000';
      const pageBoxes = boxes.filter((b) => b.page === p);
      for (const box of pageBoxes) {
        const rx = Math.floor((box.xPct / 100) * canvas.width);
        const ry = Math.floor((box.yPct / 100) * canvas.height);
        const rw = Math.ceil((box.wPct / 100) * canvas.width);
        const rh = Math.ceil((box.hPct / 100) * canvas.height);
        ctx.fillRect(rx, ry, rw, rh);
      }

      const pngBlob = await canvasToBlob(canvas, 'image/png');
      const embedded = await outDoc.embedPng(new Uint8Array(await pngBlob.arrayBuffer()));
      const newPage = outDoc.addPage([baseVp.width, baseVp.height]);
      newPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseVp.width,
        height: baseVp.height,
      });
    }
  } finally {
    await pdfJsDoc.destroy();
  }

  if (stripMetadata) {
    outDoc.setTitle('');
    outDoc.setAuthor('');
    outDoc.setSubject('');
    outDoc.setKeywords([]);
    outDoc.setCreator('');
    outDoc.setProducer('');
  }

  onProgress({ percent: 96, label: 'Guardando PDF censurado permanentemente…' });
  const outBytes = await outDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-censurado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: total,
    summary: `Censura destructiva real completada: ${boxes.length} área(s) eliminadas permanentemente en ${redactedPages.size} página(s). El texto subyacente fue destruido por completo y no puede seleccionarse ni recuperarse.`,
  };
}
