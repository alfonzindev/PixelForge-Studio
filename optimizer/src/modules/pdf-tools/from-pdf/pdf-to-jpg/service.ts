import JSZip from 'jszip';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  canvasToBlob,
  loadPdfJsDocument,
  parsePageRanges,
  renderPdfPageToCanvas,
} from '../../shared/pdfCore';

export interface RenderedPageJpg {
  pageNumber: number;
  filename: string;
  url: string;
  blob: Blob;
}

export async function convertPdfToJpg(
  file: File,
  options: { scale: number; quality: number; rangeExpr?: string },
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult & { pages: RenderedPageJpg[] }> {
  onProgress({ percent: 5, label: 'Abriendo PDF con PDF.js…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const total = pdfDoc.numPages;
  const baseName = file.name.replace(/\.pdf$/i, '');

  const targetPages = options.rangeExpr?.trim()
    ? parsePageRanges(options.rangeExpr, total)
    : Array.from({ length: total }, (_, i) => i + 1);

  if (targetPages.length === 0) {
    await pdfDoc.destroy();
    throw new Error('No hay páginas válidas seleccionadas para exportar.');
  }

  const pages: RenderedPageJpg[] = [];
  try {
    for (let i = 0; i < targetPages.length; i++) {
      if (cancelToken.cancelled) throw new Error('Exportación cancelada.');
      const pageNum = targetPages[i];
      onProgress({
        percent: Math.round(10 + ((i + 0.5) / targetPages.length) * 80),
        label: `Renderizando página ${pageNum} (${i + 1}/${targetPages.length})…`,
      });
      const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, options.scale);
      const blob = await canvasToBlob(canvas, 'image/jpeg', options.quality / 100);
      const filename = `${baseName}-pag-${String(pageNum).padStart(3, '0')}.jpg`;
      pages.push({ pageNumber: pageNum, filename, url: URL.createObjectURL(blob), blob });
    }
  } finally {
    await pdfDoc.destroy();
  }

  if (pages.length === 1) {
    onProgress({ percent: 100, label: 'Completado' });
    return {
      blob: pages[0].blob,
      filename: pages[0].filename,
      format: 'image/jpeg',
      originalSize: file.size,
      pageCount: 1,
      pages,
      summary: `Página ${pages[0].pageNumber} exportada como imagen JPG.`,
    };
  }

  onProgress({ percent: 94, label: 'Empaquetando imágenes JPG en ZIP…' });
  const zip = new JSZip();
  pages.forEach((p) => zip.file(p.filename, p.blob));
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: zipBlob,
    filename: `${baseName}-imagenes-jpg.zip`,
    format: 'application/zip',
    originalSize: file.size,
    pageCount: pages.length,
    pages,
    summary: `Se exportaron ${pages.length} páginas a formato JPG dentro de un archivo ZIP.`,
  };
}
