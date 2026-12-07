import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  extractPdfTextPages,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
} from '../../shared/pdfCore';

export interface PageComparison {
  pageNumber: number;
  leftUrl: string;
  rightUrl: string;
  diffUrl: string;
  changedPixelPercent: number;
  addedLines: string[];
  removedLines: string[];
}

export async function comparePdfDocuments(
  fileA: File,
  fileB: File,
  onProgress: (p: PdfProcessProgress) => void
): Promise<{ comparisons: PageComparison[]; report: PdfProcessResult }> {
  onProgress({ percent: 10, label: 'Cargando ambos documentos PDF…' });
  const [docA, docB] = await Promise.all([loadPdfJsDocument(fileA), loadPdfJsDocument(fileB)]);
  const maxPages = Math.max(docA.numPages, docB.numPages);

  const [textA, textB] = await Promise.all([extractPdfTextPages(docA), extractPdfTextPages(docB)]);
  const comparisons: PageComparison[] = [];
  const reportLines: string[] = [
    `# Comparación de documentos PDF`,
    `- **Documento A:** ${fileA.name} (${docA.numPages} pág.)`,
    `- **Documento B:** ${fileB.name} (${docB.numPages} pág.)`,
    '',
  ];

  try {
    for (let p = 1; p <= maxPages; p++) {
      onProgress({
        percent: Math.round(20 + (p / maxPages) * 75),
        label: `Comparando visual y textualmente página ${p} de ${maxPages}…`,
      });

      const canvasA = p <= docA.numPages ? await renderPdfPageToCanvas(docA, p, 1.15) : null;
      const canvasB = p <= docB.numPages ? await renderPdfPageToCanvas(docB, p, 1.15) : null;

      const w = Math.max(canvasA?.width ?? 1, canvasB?.width ?? 1);
      const h = Math.max(canvasA?.height ?? 1, canvasB?.height ?? 1);

      const diffCanvas = document.createElement('canvas');
      diffCanvas.width = w;
      diffCanvas.height = h;
      const dCtx = diffCanvas.getContext('2d')!;
      const imgOut = dCtx.createImageData(w, h);

      const normA = document.createElement('canvas');
      normA.width = w;
      normA.height = h;
      const ctxA = normA.getContext('2d')!;
      ctxA.fillStyle = '#ffffff';
      ctxA.fillRect(0, 0, w, h);
      if (canvasA) ctxA.drawImage(canvasA, 0, 0);

      const normB = document.createElement('canvas');
      normB.width = w;
      normB.height = h;
      const ctxB = normB.getContext('2d')!;
      ctxB.fillStyle = '#ffffff';
      ctxB.fillRect(0, 0, w, h);
      if (canvasB) ctxB.drawImage(canvasB, 0, 0);

      const dataA = ctxA.getImageData(0, 0, w, h).data;
      const dataB = ctxB.getImageData(0, 0, w, h).data;
      let changedPixels = 0;

      for (let i = 0; i < dataA.length; i += 4) {
        const delta =
          Math.abs(dataA[i] - dataB[i]) +
          Math.abs(dataA[i + 1] - dataB[i + 1]) +
          Math.abs(dataA[i + 2] - dataB[i + 2]);
        if (delta > 36) {
          changedPixels++;
          imgOut.data[i] = 225;
          imgOut.data[i + 1] = 48;
          imgOut.data[i + 2] = 64;
          imgOut.data[i + 3] = 255;
        } else {
          // Soft desaturated reference
          const lum = Math.round((dataB[i] + dataB[i + 1] + dataB[i + 2]) / 3);
          const faded = Math.min(255, Math.round(lum * 0.4 + 150));
          imgOut.data[i] = faded;
          imgOut.data[i + 1] = faded;
          imgOut.data[i + 2] = faded;
          imgOut.data[i + 3] = 255;
        }
      }
      dCtx.putImageData(imgOut, 0, 0);

      const changedPixelPercent = Math.round((changedPixels / (w * h)) * 10000) / 100;

      const linesA = new Set((textA[p - 1]?.lines ?? []).map((l) => l.text));
      const linesB = new Set((textB[p - 1]?.lines ?? []).map((l) => l.text));
      const addedLines = Array.from(linesB).filter((l) => !linesA.has(l));
      const removedLines = Array.from(linesA).filter((l) => !linesB.has(l));

      comparisons.push({
        pageNumber: p,
        leftUrl: canvasA ? canvasA.toDataURL('image/jpeg', 0.8) : '',
        rightUrl: canvasB ? canvasB.toDataURL('image/jpeg', 0.8) : '',
        diffUrl: diffCanvas.toDataURL('image/jpeg', 0.82),
        changedPixelPercent,
        addedLines,
        removedLines,
      });

      reportLines.push(`## Página ${p}`);
      reportLines.push(`- Diferencia visual de píxeles: **${changedPixelPercent}%**`);
      if (addedLines.length === 0 && removedLines.length === 0) {
        reportLines.push('- Sin cambios textuales detectados.');
      } else {
        removedLines.forEach((l) => reportLines.push(`- [-] ${l}`));
        addedLines.forEach((l) => reportLines.push(`- [+] ${l}`));
      }
      reportLines.push('');
    }
  } finally {
    await Promise.all([docA.destroy(), docB.destroy()]);
  }

  const md = reportLines.join('\n');
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  onProgress({ percent: 100, label: 'Completado' });

  return {
    comparisons,
    report: {
      blob,
      filename: 'comparacion-pdf.md',
      format: 'text/markdown',
      originalSize: fileA.size + fileB.size,
      pageCount: maxPages,
      summary: `Comparación completada sobre ${maxPages} página(s).`,
    },
  };
}
