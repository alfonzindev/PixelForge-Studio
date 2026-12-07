import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  buildPaginatedPdfFromBlocks,
  uint8ToPdfBlob,
  type DocumentBlock,
} from '../../shared/pdfCore';

function parseHtmlToBlocks(html: string): DocumentBlock[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: DocumentBlock[] = [];

  function walk(node: Element) {
    const tag = node.tagName.toLowerCase();
    if (tag === 'h1') {
      blocks.push({ type: 'h1', text: node.textContent || '' });
      return;
    }
    if (tag === 'h2') {
      blocks.push({ type: 'h2', text: node.textContent || '' });
      return;
    }
    if (tag === 'h3' || tag === 'h4') {
      blocks.push({ type: 'h3', text: node.textContent || '' });
      return;
    }
    if (tag === 'p') {
      const txt = (node.textContent || '').trim();
      if (txt) blocks.push({ type: 'paragraph', text: txt });
      return;
    }
    if (tag === 'li') {
      const txt = (node.textContent || '').trim();
      if (txt) blocks.push({ type: 'bullet', text: txt });
      return;
    }
    if (tag === 'hr') {
      blocks.push({ type: 'divider' });
      return;
    }
    if (tag === 'table') {
      const rows: string[][] = [];
      node.querySelectorAll('tr').forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('th,td')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim()
        );
        if (cells.length > 0) rows.push(cells);
      });
      if (rows.length > 0) blocks.push({ type: 'table', rows });
      return;
    }
    Array.from(node.children).forEach((child) => walk(child));
  }

  Array.from(doc.body.children).forEach((child) => walk(child));
  if (blocks.length === 0) {
    const fallback = (doc.body.textContent || '').trim();
    if (fallback) {
      fallback.split(/\n+/).forEach((line) => blocks.push({ type: 'paragraph', text: line }));
    }
  }
  return blocks;
}

export async function convertWordToPdf(
  file: File,
  pageSize: 'A4' | 'Letter',
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 20, label: 'Leyendo documento Word (.docx) localmente con Mammoth…' });
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const converted = await mammoth.convertToHtml({ arrayBuffer });

  onProgress({ percent: 60, label: 'Estructurando encabezados, párrafos y tablas…' });
  const blocks = parseHtmlToBlocks(converted.value);
  if (blocks.length === 0) {
    throw new Error('No se encontró texto legible dentro del archivo .docx.');
  }

  onProgress({ percent: 85, label: 'Maquetando PDF con texto seleccionable…' });
  const baseName = file.name.replace(/\.docx$/i, '');
  const { bytes, pageCount } = await buildPaginatedPdfFromBlocks({
    title: baseName,
    blocks,
    pageSize,
  });

  onProgress({ percent: 100, label: 'Completado' });
  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount,
    summary: `Documento Word convertido localmente a PDF (${pageCount} páginas) con texto seleccionable.`,
    warnings: [
      'La conversión local reproduce encabezados, párrafos, listas y tablas estándar. Fuentes personalizadas, encabezados/pies complejos, columnas múltiples y formas flotantes de Word no se replican 1:1 sin LibreOffice/Word.',
    ],
  };
}
