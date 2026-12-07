import { PDFDocument } from '@cantoo/pdf-lib';
import JSZip from 'jszip';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { parsePageRanges, uint8ToPdfBlob } from '../../shared/pdfCore';

export type SplitMode = 'ranges' | 'every-n' | 'all-single';

export async function splitPdfFile(
  file: File,
  options: { mode: SplitMode; rangesText?: string; chunkSize?: number },
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  onProgress({ percent: 10, label: 'Cargando documento PDF…' });
  const srcBytes = new Uint8Array(await file.arrayBuffer());
  const srcDoc = await PDFDocument.load(srcBytes);
  const totalPages = srcDoc.getPageCount();
  const baseName = file.name.replace(/\.pdf$/i, '');

  const groups: Array<{ label: string; pages: number[] }> = [];

  if (options.mode === 'all-single') {
    for (let p = 1; p <= totalPages; p++) {
      groups.push({ label: `pag-${String(p).padStart(3, '0')}`, pages: [p] });
    }
  } else if (options.mode === 'every-n') {
    const n = Math.max(1, Math.min(totalPages, options.chunkSize ?? 1));
    for (let start = 1; start <= totalPages; start += n) {
      const end = Math.min(totalPages, start + n - 1);
      const pages: number[] = [];
      for (let p = start; p <= end; p++) pages.push(p);
      groups.push({ label: `pags-${start}-${end}`, pages });
    }
  } else {
    // Custom ranges separated by semicolons or lines (each creates a separate PDF)
    const rawGroups = (options.rangesText ?? '')
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (rawGroups.length === 0) {
      throw new Error('Indica al menos un rango válido (ej. "1-3; 4-6").');
    }
    rawGroups.forEach((expr, idx) => {
      const pages = parsePageRanges(expr, totalPages);
      if (pages.length === 0) throw new Error(`El rango "${expr}" no seleccionó páginas.`);
      groups.push({ label: `parte-${idx + 1}`, pages });
    });
  }

  if (groups.length === 1) {
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(
      srcDoc,
      groups[0].pages.map((p) => p - 1)
    );
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save({ useObjectStreams: true });
    onProgress({ percent: 100, label: 'Completado' });
    return {
      blob: uint8ToPdfBlob(bytes),
      filename: `${baseName}-${groups[0].label}.pdf`,
      format: 'application/pdf',
      originalSize: file.size,
      pageCount: outDoc.getPageCount(),
      summary: `Se generó 1 archivo PDF con ${outDoc.getPageCount()} páginas.`,
    };
  }

  const zip = new JSZip();
  for (let i = 0; i < groups.length; i++) {
    if (cancelToken.cancelled) throw new Error('Operación cancelada por el usuario.');
    const g = groups[i];
    onProgress({
      percent: Math.round(15 + ((i + 1) / groups.length) * 75),
      label: `Generando parte ${i + 1} de ${groups.length}…`,
    });

    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(
      srcDoc,
      g.pages.map((p) => p - 1)
    );
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save({ useObjectStreams: true });
    zip.file(`${baseName}-${g.label}.pdf`, bytes);
  }

  onProgress({ percent: 95, label: 'Empaquetando archivos en ZIP…' });
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: zipBlob,
    filename: `${baseName}-dividido.zip`,
    format: 'application/zip',
    originalSize: file.size,
    pageCount: totalPages,
    summary: `Documento de ${totalPages} páginas dividido en ${groups.length} archivos PDF dentro de un ZIP.`,
  };
}
