import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  buildPaginatedPdfFromBlocks,
  uint8ToPdfBlob,
  type DocumentBlock,
} from '../../shared/pdfCore';

export async function convertHtmlToPdf(
  htmlSource: string,
  title: string,
  originalSize: number,
  pageSize: 'A4' | 'Letter',
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Analizando estructura DOM del HTML de forma segura…' });
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlSource, 'text/html');
  // Strip scripts and styles completely for safety
  doc.querySelectorAll('script, style, noscript, iframe').forEach((el) => el.remove());

  const blocks: DocumentBlock[] = [];
  const docTitle = doc.title?.trim() || title;

  function traverse(el: Element) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1') {
      blocks.push({ type: 'h1', text: el.textContent || '' });
      return;
    }
    if (tag === 'h2') {
      blocks.push({ type: 'h2', text: el.textContent || '' });
      return;
    }
    if (tag === 'h3' || tag === 'h4') {
      blocks.push({ type: 'h3', text: el.textContent || '' });
      return;
    }
    if (tag === 'p' || tag === 'blockquote' || tag === 'pre') {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ type: 'paragraph', text: t });
      return;
    }
    if (tag === 'li') {
      const t = (el.textContent || '').trim();
      if (t) blocks.push({ type: 'bullet', text: t });
      return;
    }
    if (tag === 'hr') {
      blocks.push({ type: 'divider' });
      return;
    }
    if (tag === 'table') {
      const rows: string[][] = [];
      el.querySelectorAll('tr').forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll('th,td')).map((c) =>
          (c.textContent || '').replace(/\s+/g, ' ').trim()
        );
        if (cells.length) rows.push(cells);
      });
      if (rows.length) blocks.push({ type: 'table', rows });
      return;
    }
    Array.from(el.children).forEach((child) => traverse(child));
  }

  Array.from(doc.body.children).forEach((c) => traverse(c));
  if (blocks.length === 0) {
    const plain = (doc.body.textContent || '').trim();
    if (!plain) throw new Error('El HTML no contiene contenido textual legible.');
    plain.split(/\n+/).forEach((line) => blocks.push({ type: 'paragraph', text: line }));
  }

  onProgress({ percent: 75, label: 'Generando documento PDF paginado…' });
  const { bytes, pageCount } = await buildPaginatedPdfFromBlocks({
    title: docTitle,
    blocks,
    pageSize,
  });

  onProgress({ percent: 100, label: 'Completado' });
  const safeFile = title.replace(/\.(html|htm)$/i, '') || 'documento-html';

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${safeFile}.pdf`,
    format: 'application/pdf',
    originalSize,
    pageCount,
    summary: `HTML convertido localmente a PDF (${pageCount} páginas) con texto seleccionable.`,
    warnings: [
      'El motor local convierte la estructura semántica HTML (encabezados, párrafos, listas y tablas) de forma segura sin ejecutar scripts ni cargar hojas CSS externas.',
    ],
  };
}
