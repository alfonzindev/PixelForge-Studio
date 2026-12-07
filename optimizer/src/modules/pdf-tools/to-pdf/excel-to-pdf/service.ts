import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  buildPaginatedPdfFromBlocks,
  uint8ToPdfBlob,
  type DocumentBlock,
} from '../../shared/pdfCore';

export async function convertExcelToPdf(
  file: File,
  options: { landscape: boolean; pageSize: 'A4' | 'Letter' },
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 20, label: 'Leyendo hojas de cálculo localmente con SheetJS…' });
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const workbook = XLSX.read(buf, { type: 'array' });

  const blocks: DocumentBlock[] = [];
  let totalRows = 0;

  workbook.SheetNames.forEach((sheetName, idx) => {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][];
    const cleaned = rows
      .map((r) => r.map((cell) => String(cell ?? '').trim()))
      .filter((r) => r.some((cell) => cell.length > 0));

    if (cleaned.length === 0) return;
    if (idx > 0) blocks.push({ type: 'pageBreak' });
    blocks.push({ type: 'h2', text: `Hoja: ${sheetName}` });
    blocks.push({ type: 'table', rows: cleaned });
    totalRows += cleaned.length;
  });

  if (blocks.length === 0) {
    throw new Error('No se encontraron celdas con datos en este libro.');
  }

  onProgress({ percent: 75, label: 'Renderizando tablas paginadas en PDF…' });
  const baseName = file.name.replace(/\.(xlsx|xls|csv)$/i, '');
  const { bytes, pageCount } = await buildPaginatedPdfFromBlocks({
    title: baseName,
    blocks,
    pageSize: options.pageSize,
    landscape: options.landscape,
  });

  onProgress({ percent: 100, label: 'Completado' });
  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount,
    summary: `Se exportaron ${workbook.SheetNames.length} hoja(s) (${totalRows} filas) a un PDF de ${pageCount} páginas.`,
    warnings: [
      'Las tablas con muchas columnas se ajustan proporcionalmente al ancho de página (se recomienda orientación horizontal). Gráficos de Excel y formatos condicionales avanzados no se incluyen en la conversión local.',
    ],
  };
}
