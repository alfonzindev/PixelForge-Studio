import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { extractPdfTextPages, loadPdfJsDocument, type PdfTextItem } from '../../shared/pdfCore';

function clusterItemsIntoTable(items: PdfTextItem[]): string[][] {
  if (items.length === 0) return [];

  // Group into rows by Y coordinate
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > 4) return b.y - a.y;
    return a.x - b.x;
  });

  const rows: Array<{ y: number; items: PdfTextItem[] }> = [];
  for (const item of sorted) {
    const existing = rows.find((r) => Math.abs(r.y - item.y) <= Math.max(4, item.fontSize * 0.45));
    if (existing) existing.items.push(item);
    else rows.push({ y: item.y, items: [item] });
  }

  // Split each row into columns whenever horizontal gap exceeds 14pt
  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    const cells: string[] = [];
    let current = '';
    let prevEnd = 0;

    for (const it of row.items) {
      if (current && it.x - prevEnd > 14) {
        cells.push(current.trim());
        current = it.str;
      } else {
        if (current && it.x - prevEnd > 2 && !current.endsWith(' ')) {
          current += ' ';
        }
        current += it.str;
      }
      prevEnd = it.x + it.width;
    }
    if (current.trim()) cells.push(current.trim());
    return cells;
  });
}

export async function convertPdfToExcel(
  file: File,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 15, label: 'Analizando coordenadas de texto en el PDF…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const pages = await extractPdfTextPages(pdfDoc, (done, tot) => {
    onProgress({
      percent: Math.round(15 + (done / tot) * 55),
      label: `Extrayendo celdas de página ${done} de ${tot}…`,
    });
  });
  await pdfDoc.destroy();

  const totalItems = pages.reduce((acc, p) => acc + p.items.length, 0);
  if (totalItems === 0) {
    throw new Error(
      'No se detectó texto extraíble en el PDF. Si es una tabla escaneada, aplica primero OCR PDF.'
    );
  }

  onProgress({ percent: 78, label: 'Generando libro Excel (.xlsx) con SheetJS…' });
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  let totalRows = 0;

  pages.forEach((page) => {
    const matrix = clusterItemsIntoTable(page.items);
    totalRows += matrix.length;
    const sheet = XLSX.utils.aoa_to_sheet(matrix.length ? matrix : [['(Sin texto)']]);
    XLSX.utils.book_append_sheet(wb, sheet, `Pagina_${page.pageNumber}`);
  });

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([outArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob,
    filename: `${baseName}.xlsx`,
    format: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Se extrajeron ${totalRows} fila(s) en ${pages.length} hoja(s) del libro Excel (.xlsx).`,
    warnings: [
      'La detección de columnas se basa en separación espacial de coordenadas X/Y en el PDF. Tablas con celdas combinadas irregulares, bordes gráficos complejos o texto girado pueden requerir ajuste manual en Excel.',
    ],
  };
}
