import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

export interface PdfOverlayItem {
  id: string;
  kind: 'text' | 'highlight' | 'image';
  page: number; // 1-based
  xPct: number; // 0..100 from left
  yPct: number; // 0..100 from top
  text?: string;
  fontSize?: number;
  colorHex?: string;
  widthPct?: number;
  heightPct?: number;
  imageBytes?: Uint8Array;
  imageKind?: 'png' | 'jpg';
  label: string;
}

export interface PdfMetadataPatch {
  title?: string;
  author?: string;
  subject?: string;
}

function hexToRgbTuple(hex = '#17243a'): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  if (Number.isNaN(num)) return [0.09, 0.14, 0.23];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export async function applyPdfEdits(
  file: File,
  overlays: PdfOverlayItem[],
  metadata: PdfMetadataPatch,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  if (metadata.title?.trim()) pdfDoc.setTitle(sanitizeWinAnsi(metadata.title.trim()));
  if (metadata.author?.trim()) pdfDoc.setAuthor(sanitizeWinAnsi(metadata.author.trim()));
  if (metadata.subject?.trim()) pdfDoc.setSubject(sanitizeWinAnsi(metadata.subject.trim()));

  onProgress({ percent: 65, label: `Aplicando ${overlays.length} elemento(s)…` });
  for (const item of overlays) {
    const page = pages[item.page - 1];
    if (!page) continue;
    const { width, height } = page.getSize();
    const px = (item.xPct / 100) * width;
    const pyTop = (item.yPct / 100) * height;

    if (item.kind === 'text' && item.text) {
      const [r, g, b] = hexToRgbTuple(item.colorHex);
      const size = item.fontSize ?? 14;
      page.drawText(sanitizeWinAnsi(item.text), {
        x: px,
        y: Math.max(8, height - pyTop - size),
        size,
        font,
        color: rgb(r, g, b),
      });
    } else if (item.kind === 'highlight') {
      const boxW = ((item.widthPct ?? 24) / 100) * width;
      const boxH = ((item.heightPct ?? 4) / 100) * height;
      page.drawRectangle({
        x: px,
        y: Math.max(0, height - pyTop - boxH),
        width: boxW,
        height: boxH,
        color: rgb(1, 0.92, 0.25),
        opacity: 0.42,
      });
    } else if (item.kind === 'image' && item.imageBytes) {
      const embedded =
        item.imageKind === 'png'
          ? await pdfDoc.embedPng(item.imageBytes)
          : await pdfDoc.embedJpg(item.imageBytes);
      const drawW = ((item.widthPct ?? 25) / 100) * width;
      const drawH = (embedded.height / embedded.width) * drawW;
      page.drawImage(embedded, {
        x: px,
        y: Math.max(0, height - pyTop - drawH),
        width: drawW,
        height: drawH,
      });
    }
  }

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-editado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Ediciones guardadas (${overlays.length} elemento(s) y metadatos actualizados).`,
  };
}
