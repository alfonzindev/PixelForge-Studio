import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
  sanitizeWinAnsi,
  uint8ToPdfBlob,
} from '../../shared/pdfCore';

export async function runLocalOcrPdf(
  file: File,
  language: string,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult & { extractedText: string }> {
  onProgress({ percent: 5, label: 'Cargando motor OCR local (Tesseract.js)…' });
  const { createWorker } = await import('tesseract.js');
  const pdfJsDoc = await loadPdfJsDocument(file);
  const total = pdfJsDoc.numPages;

  const outDoc = await PDFDocument.create();
  const font = await outDoc.embedFont(StandardFonts.Helvetica);
  const worker = await createWorker(language, 1, {
    logger: (m) => {
      if (m.status === 'loading language traineddata') {
        onProgress({ percent: 10, label: `Preparando modelo de idioma local (${language})…` });
      }
    },
  });

  const pageTexts: string[] = [];

  try {
    for (let p = 1; p <= total; p++) {
      if (cancelToken.cancelled) throw new Error('OCR cancelado por el usuario.');
      onProgress({
        percent: Math.round(12 + ((p - 0.5) / total) * 82),
        label: `Reconociendo texto en página ${p} de ${total}…`,
      });

      const page = await pdfJsDoc.getPage(p);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = 2;
      const canvas = await renderPdfPageToCanvas(pdfJsDoc, p, scale);

      const { data } = await worker.recognize(canvas);
      const pageText = (data.text || '').trim();
      pageTexts.push(`--- Página ${p} ---\n${pageText}`);

      // Embed rendered image + invisible searchable text layer in the output PDF
      const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.88);
      const embedded = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
      const outPage = outDoc.addPage([baseVp.width, baseVp.height]);
      outPage.drawImage(embedded, { x: 0, y: 0, width: baseVp.width, height: baseVp.height });

      // Overlay recognized lines with opacity 0 so text becomes selectable/searchable
      const lines = pageText.split('\n').filter(Boolean);
      const stepY = baseVp.height / Math.max(lines.length + 2, 12);
      lines.forEach((line, idx) => {
        const clean = sanitizeWinAnsi(line).slice(0, 180);
        if (!clean) return;
        outPage.drawText(clean, {
          x: 24,
          y: Math.max(12, baseVp.height - (idx + 1) * stepY),
          size: 10,
          font,
          color: rgb(0, 0, 0),
          opacity: 0.001,
        });
      });
    }
  } finally {
    await worker.terminate();
    await pdfJsDoc.destroy();
  }

  onProgress({ percent: 96, label: 'Generando PDF buscable…' });
  const bytes = await outDoc.save({ useObjectStreams: true });
  const extractedText = pageTexts.join('\n\n');
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}-ocr.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: total,
    extractedText,
    previewText: extractedText.slice(0, 4000) + (extractedText.length > 4000 ? '\n…' : ''),
    summary: `OCR completado localmente sobre ${total} página(s) con Tesseract.js (${language}). Se generó un PDF con capa de texto buscable y transcripción descargable.`,
  };
}
