import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument, StandardFonts, rgb, type PDFFont } from '@cantoo/pdf-lib';

// Configure PDF.js worker strictly from local bundled Vite asset (zero external CDN requests)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export { pdfjsLib };

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface PdfPageTextData {
  pageNumber: number;
  width: number;
  height: number;
  items: PdfTextItem[];
  lines: Array<{
    y: number;
    fontSize: number;
    text: string;
  }>;
  fullText: string;
}

export type LoadedPdfDocument = pdfjsLib.PDFDocumentProxy & {
  destroy: () => Promise<void>;
};

export async function loadPdfJsDocument(
  source: File | Uint8Array | ArrayBuffer,
  password?: string
): Promise<LoadedPdfDocument> {
  let data: Uint8Array;
  if (source instanceof File) {
    data = new Uint8Array(await source.arrayBuffer());
  } else if (source instanceof Uint8Array) {
    data = source.slice();
  } else {
    data = new Uint8Array(source).slice();
  }

  const loadingTask = pdfjsLib.getDocument({
    data,
    password,
    useSystemFonts: true,
  });
  const doc = await loadingTask.promise;
  return Object.assign(doc, {
    destroy: () => loadingTask.destroy(),
  });
}

export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.5
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('No se pudo inicializar el contexto gráfico 2D.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  }).promise;

  page.cleanup();
  return canvas;
}

export async function renderPdfPageThumbnail(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  targetWidth = 180
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(1.5, targetWidth / Math.max(1, baseViewport.width));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return '';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  page.cleanup();
  return canvas.toDataURL('image/jpeg', 0.78);
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo codificar la imagen de página.'))),
      mime,
      mime === 'image/png' ? undefined : quality
    );
  });
}

export async function extractPdfTextPages(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  onProgress?: (page: number, total: number) => void
): Promise<PdfPageTextData[]> {
  const pages: PdfPageTextData[] = [];
  const total = pdfDoc.numPages;

  for (let p = 1; p <= total; p++) {
    const page = await pdfDoc.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    const items: PdfTextItem[] = [];
    for (const raw of textContent.items) {
      if (!('str' in raw)) continue;
      const str = raw.str;
      if (!str) continue;
      const tx = raw.transform as number[];
      const x = tx[4] ?? 0;
      const y = tx[5] ?? 0;
      const fontSize = Math.max(6, Math.hypot(tx[0] ?? 10, tx[1] ?? 0));
      items.push({
        str,
        x,
        y,
        width: raw.width ?? 0,
        height: raw.height ?? fontSize,
        fontSize,
      });
    }

    // Group items into visual horizontal lines by Y coordinate (top to bottom)
    const sorted = [...items].sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
      return a.x - b.x;
    });

    const lineBuckets: Array<{ y: number; items: PdfTextItem[] }> = [];
    for (const item of sorted) {
      const bucket = lineBuckets.find((b) => Math.abs(b.y - item.y) <= Math.max(4, item.fontSize * 0.45));
      if (bucket) {
        bucket.items.push(item);
      } else {
        lineBuckets.push({ y: item.y, items: [item] });
      }
    }

    const lines = lineBuckets
      .map((bucket) => {
        bucket.items.sort((a, b) => a.x - b.x);
        let text = '';
        let prevEnd = 0;
        let maxFont = 0;
        for (const it of bucket.items) {
          if (text && it.x - prevEnd > Math.max(2, it.fontSize * 0.25) && !text.endsWith(' ')) {
            text += ' ';
          }
          text += it.str;
          prevEnd = it.x + it.width;
          if (it.fontSize > maxFont) maxFont = it.fontSize;
        }
        return {
          y: bucket.y,
          fontSize: Math.round(maxFont * 10) / 10,
          text: text.replace(/\s+/g, ' ').trim(),
        };
      })
      .filter((l) => l.text.length > 0);

    pages.push({
      pageNumber: p,
      width: viewport.width,
      height: viewport.height,
      items,
      lines,
      fullText: lines.map((l) => l.text).join('\n'),
    });

    page.cleanup();
    onProgress?.(p, total);
  }

  return pages;
}

/**
 * Parses human page range expressions such as "1-3, 5, 8-10" into sorted unique 1-based page numbers.
 */
export function parsePageRanges(expr: string, totalPages: number): number[] {
  const clean = expr.trim();
  if (!clean) return [];
  const result = new Set<number>();

  for (const part of clean.split(',')) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes('-')) {
      const [rawStart, rawEnd] = token.split('-').map((s) => parseInt(s.trim(), 10));
      if (Number.isNaN(rawStart) || Number.isNaN(rawEnd)) {
        throw new Error(`Rango inválido: "${token}". Usa el formato "1-3, 5".`);
      }
      const start = Math.max(1, Math.min(rawStart, rawEnd));
      const end = Math.min(totalPages, Math.max(rawStart, rawEnd));
      for (let i = start; i <= end; i++) result.add(i);
    } else {
      const num = parseInt(token, 10);
      if (Number.isNaN(num) || num < 1 || num > totalPages) {
        throw new Error(`Página fuera de rango: "${token}" (el documento tiene ${totalPages} páginas).`);
      }
      result.add(num);
    }
  }

  return Array.from(result).sort((a, b) => a - b);
}

/**
 * Sanitizes Unicode text so StandardFonts (WinAnsi) in pdf-lib never crash on unsupported glyphs.
 */
export function sanitizeWinAnsi(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2013|\u2014/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

export function wrapTextToWidth(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizeWinAnsi(text);
  const words = safe.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!word) continue;
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break ultra-long word if wider than maxWidth
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [''];
}

export interface DocumentBlock {
  type: 'h1' | 'h2' | 'h3' | 'paragraph' | 'bullet' | 'table' | 'divider' | 'pageBreak';
  text?: string;
  rows?: string[][];
}

export async function buildPaginatedPdfFromBlocks(params: {
  title?: string;
  blocks: DocumentBlock[];
  pageSize?: 'A4' | 'Letter';
  landscape?: boolean;
}): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const pdfDoc = await PDFDocument.create();
  if (params.title) pdfDoc.setTitle(sanitizeWinAnsi(params.title));
  pdfDoc.setCreator('PixelForge Studio — PDF Tools (Local)');

  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const baseW = params.pageSize === 'Letter' ? 612 : 595.28;
  const baseH = params.pageSize === 'Letter' ? 792 : 841.89;
  const pageW = params.landscape ? baseH : baseW;
  const pageH = params.landscape ? baseW : baseH;
  const margin = 48;
  const maxWidth = pageW - margin * 2;

  let page = pdfDoc.addPage([pageW, pageH]);
  let cursorY = pageH - margin;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < margin) {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - margin;
    }
  };

  for (const block of params.blocks) {
    if (block.type === 'pageBreak') {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - margin;
      continue;
    }

    if (block.type === 'divider') {
      ensureSpace(16);
      page.drawLine({
        start: { x: margin, y: cursorY - 6 },
        end: { x: pageW - margin, y: cursorY - 6 },
        thickness: 0.75,
        color: rgb(0.82, 0.86, 0.91),
      });
      cursorY -= 16;
      continue;
    }

    if (block.type === 'table') {
      if (block.rows && block.rows.length > 0) {
        const colCount = Math.max(1, ...block.rows.map((r) => r.length));
        const colW = maxWidth / colCount;
        const fontSize = Math.max(7.5, Math.min(9.5, 68 / colCount));
        const rowHeight = fontSize + 10;

        for (let rIdx = 0; rIdx < block.rows.length; rIdx++) {
          ensureSpace(rowHeight + 4);
          const row = block.rows[rIdx];
          const isHeader = rIdx === 0;

          if (isHeader) {
            page.drawRectangle({
              x: margin,
              y: cursorY - rowHeight,
              width: maxWidth,
              height: rowHeight,
              color: rgb(0.14, 0.24, 0.36),
            });
          } else if (rIdx % 2 === 0) {
            page.drawRectangle({
              x: margin,
              y: cursorY - rowHeight,
              width: maxWidth,
              height: rowHeight,
              color: rgb(0.95, 0.97, 0.99),
            });
          }

          for (let cIdx = 0; cIdx < colCount; cIdx++) {
            const cellVal = sanitizeWinAnsi(String(row[cIdx] ?? ''));
            const cellFont = isHeader ? bold : regular;
            const truncated = wrapTextToWidth(cellVal, cellFont, fontSize, colW - 8)[0] ?? '';
            page.drawText(truncated, {
              x: margin + cIdx * colW + 4,
              y: cursorY - rowHeight + 4,
              size: fontSize,
              font: cellFont,
              color: isHeader ? rgb(1, 1, 1) : rgb(0.14, 0.18, 0.25),
            });
          }

          page.drawRectangle({
            x: margin,
            y: cursorY - rowHeight,
            width: maxWidth,
            height: rowHeight,
            borderWidth: 0.4,
            borderColor: rgb(0.82, 0.86, 0.91),
          });
          cursorY -= rowHeight;
        }
        cursorY -= 10;
      }
      continue;
    }

    const text = (block.text ?? '').trim();
    if (!text) continue;

    const styleMap = {
      h1: { size: 18, font: bold, gapBefore: 8, gapAfter: 8, indent: 0, color: rgb(0.09, 0.15, 0.24) },
      h2: { size: 14, font: bold, gapBefore: 8, gapAfter: 6, indent: 0, color: rgb(0.14, 0.24, 0.36) },
      h3: { size: 12, font: bold, gapBefore: 6, gapAfter: 4, indent: 0, color: rgb(0.2, 0.3, 0.45) },
      paragraph: { size: 10.5, font: regular, gapBefore: 0, gapAfter: 7, indent: 0, color: rgb(0.16, 0.2, 0.28) },
      bullet: { size: 10.5, font: regular, gapBefore: 0, gapAfter: 5, indent: 14, color: rgb(0.16, 0.2, 0.28) },
    };

    const st = styleMap[block.type];
    const lineHeight = st.size * 1.42;
    const prefix = block.type === 'bullet' ? '* ' : '';
    const wrapped = wrapTextToWidth(`${prefix}${text}`, st.font, st.size, maxWidth - st.indent);

    cursorY -= st.gapBefore;
    for (const line of wrapped) {
      ensureSpace(lineHeight + 2);
      page.drawText(line, {
        x: margin + st.indent,
        y: cursorY - st.size,
        size: st.size,
        font: st.font,
        color: st.color,
      });
      cursorY -= lineHeight;
    }
    cursorY -= st.gapAfter;
  }

  const bytes = await pdfDoc.save({ useObjectStreams: true });
  return { bytes, pageCount: pdfDoc.getPageCount() };
}

export function uint8ToPdfBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'application/pdf' });
}
