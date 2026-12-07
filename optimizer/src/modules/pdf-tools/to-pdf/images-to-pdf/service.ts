import { PDFDocument } from '@cantoo/pdf-lib';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export type ImagePageSize = 'A4' | 'Letter' | 'fit';

async function fileToEmbeddableBytes(file: File): Promise<{ bytes: Uint8Array; kind: 'png' | 'jpg' }> {
  const lower = file.name.toLowerCase();
  if (file.type === 'image/png' || lower.endsWith('.png')) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'png' };
  }
  if (file.type === 'image/jpeg' || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), kind: 'jpg' };
  }
  // Convert WebP or other browser-decodable image locally via Canvas to PNG
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el lienzo.');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo convertir imagen'))), 'image/png')
  );
  return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: 'png' };
}

export async function convertImagesToPdf(
  files: File[],
  options: { pageSize: ImagePageSize; orientation: 'portrait' | 'landscape'; marginPt: number },
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  if (files.length === 0) throw new Error('Selecciona al menos una imagen.');

  const pdfDoc = await PDFDocument.create();
  let totalIn = 0;

  for (let i = 0; i < files.length; i++) {
    if (cancelToken.cancelled) throw new Error('Conversión cancelada.');
    const file = files[i];
    totalIn += file.size;
    onProgress({
      percent: Math.round(((i + 0.5) / files.length) * 90),
      label: `Insertando imagen ${i + 1} de ${files.length} (${file.name})…`,
    });

    const { bytes, kind } = await fileToEmbeddableBytes(file);
    const img = kind === 'png' ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

    if (options.pageSize === 'fit') {
      const page = pdfDoc.addPage([img.width + options.marginPt * 2, img.height + options.marginPt * 2]);
      page.drawImage(img, {
        x: options.marginPt,
        y: options.marginPt,
        width: img.width,
        height: img.height,
      });
    } else {
      const baseW = options.pageSize === 'Letter' ? 612 : 595.28;
      const baseH = options.pageSize === 'Letter' ? 792 : 841.89;
      const pw = options.orientation === 'landscape' ? baseH : baseW;
      const ph = options.orientation === 'landscape' ? baseW : baseH;
      const page = pdfDoc.addPage([pw, ph]);

      const availW = Math.max(20, pw - options.marginPt * 2);
      const availH = Math.max(20, ph - options.marginPt * 2);
      const scale = Math.min(availW / img.width, availH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;

      page.drawImage(img, {
        x: (pw - drawW) / 2,
        y: (ph - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }

  onProgress({ percent: 95, label: 'Guardando PDF…' });
  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: 'imagenes-a-pdf.pdf',
    format: 'application/pdf',
    originalSize: totalIn,
    pageCount: pdfDoc.getPageCount(),
    summary: `${files.length} imagen(es) convertidas a un PDF de ${pdfDoc.getPageCount()} páginas.`,
  };
}
