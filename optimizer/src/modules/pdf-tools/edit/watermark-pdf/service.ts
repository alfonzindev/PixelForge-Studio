import { PDFDocument, StandardFonts, degrees, rgb } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

export interface WatermarkOptions {
  kind: 'text' | 'image';
  text?: string;
  imageFile?: File | null;
  opacity: number; // 0.05..1
  angleDeg: number;
  fontSize: number;
  imageScale: number; // 0.1..0.9 of page width
  tiled: boolean;
}

export async function applyPdfWatermark(
  file: File,
  options: WatermarkOptions,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 20, label: 'Cargando documento…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const pages = pdfDoc.getPages();

  if (options.kind === 'image') {
    if (!options.imageFile) throw new Error('Selecciona una imagen PNG o JPG para la marca de agua.');
    const imgBytes = new Uint8Array(await options.imageFile.arrayBuffer());
    const lower = options.imageFile.name.toLowerCase();
    const embedded = lower.endsWith('.png')
      ? await pdfDoc.embedPng(imgBytes)
      : await pdfDoc.embedJpg(imgBytes);

    onProgress({ percent: 65, label: 'Estampando marca de agua de imagen…' });
    pages.forEach((page) => {
      const { width, height } = page.getSize();
      const targetW = width * options.imageScale;
      const targetH = (embedded.height / embedded.width) * targetW;
      page.drawImage(embedded, {
        x: (width - targetW) / 2,
        y: (height - targetH) / 2,
        width: targetW,
        height: targetH,
        opacity: options.opacity,
        rotate: degrees(options.angleDeg),
      });
    });
  } else {
    const label = sanitizeWinAnsi(options.text?.trim() || 'CONFIDENCIAL');
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    onProgress({ percent: 65, label: 'Estampando marca de agua de texto…' });

    pages.forEach((page) => {
      const { width, height } = page.getSize();
      const textW = font.widthOfTextAtSize(label, options.fontSize);

      if (options.tiled) {
        const stepX = Math.max(textW + 80, 180);
        const stepY = Math.max(options.fontSize * 3.5, 130);
        for (let y = 40; y < height; y += stepY) {
          for (let x = 20; x < width; x += stepX) {
            page.drawText(label, {
              x,
              y,
              size: options.fontSize,
              font,
              color: rgb(0.32, 0.39, 0.5),
              opacity: options.opacity,
              rotate: degrees(options.angleDeg),
            });
          }
        }
      } else {
        page.drawText(label, {
          x: Math.max(20, (width - textW * 0.7) / 2),
          y: height / 2 - options.fontSize / 2,
          size: options.fontSize,
          font,
          color: rgb(0.32, 0.39, 0.5),
          opacity: options.opacity,
          rotate: degrees(options.angleDeg),
        });
      }
    });
  }

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-marca-agua.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Marca de agua aplicada en ${pages.length} página(s).`,
  };
}
