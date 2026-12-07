import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { extractPdfTextPages, loadPdfJsDocument } from '../../shared/pdfCore';

export async function convertPdfToMarkdown(
  file: File,
  includePageHeaders: boolean,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult & { markdown: string }> {
  onProgress({ percent: 15, label: 'Analizando texto y tamaños tipográficos con PDF.js…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const pages = await extractPdfTextPages(pdfDoc, (done, tot) => {
    onProgress({
      percent: Math.round(15 + (done / tot) * 75),
      label: `Convirtiendo página ${done} de ${tot}…`,
    });
  });
  await pdfDoc.destroy();

  const allSizes = pages.flatMap((p) => p.lines.map((l) => l.fontSize)).sort((a, b) => a - b);
  const bodySize = allSizes[Math.floor(allSizes.length / 2)] || 11;

  const chunks: string[] = [];
  pages.forEach((page, idx) => {
    if (includePageHeaders) {
      if (idx > 0) chunks.push('---');
      chunks.push(`<!-- Página ${page.pageNumber} -->`);
    }
    for (const line of page.lines) {
      const txt = line.text.trim();
      if (!txt) continue;
      if (line.fontSize >= bodySize * 1.5) {
        chunks.push(`# ${txt}`);
      } else if (line.fontSize >= bodySize * 1.25) {
        chunks.push(`## ${txt}`);
      } else if (/^[•●▪\-*]\s+/.test(txt)) {
        chunks.push(`- ${txt.replace(/^[•●▪\-*]\s+/, '')}`);
      } else {
        chunks.push(txt);
      }
    }
  });

  const markdown = chunks.join('\n\n').trim();
  if (!markdown) {
    throw new Error('No se encontró texto seleccionable en este PDF. Usa OCR PDF primero.');
  }

  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob,
    filename: `${baseName}.md`,
    format: 'text/markdown',
    originalSize: file.size,
    pageCount: pages.length,
    markdown,
    previewText: markdown.slice(0, 6000) + (markdown.length > 6000 ? '\n…' : ''),
    summary: `Markdown (.md) generado con ${pages.length} página(s) y ${markdown.length.toLocaleString('es-ES')} caracteres.`,
  };
}
