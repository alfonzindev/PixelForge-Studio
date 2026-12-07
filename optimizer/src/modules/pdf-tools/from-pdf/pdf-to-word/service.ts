import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { extractPdfTextPages, loadPdfJsDocument } from '../../shared/pdfCore';

export async function convertPdfToWord(
  file: File,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 15, label: 'Extrayendo estructura textual del PDF con PDF.js…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const pages = await extractPdfTextPages(pdfDoc, (done, total) => {
    onProgress({
      percent: Math.round(15 + (done / total) * 55),
      label: `Leyendo página ${done} de ${total}…`,
    });
  });
  await pdfDoc.destroy();

  const totalTextChars = pages.reduce((acc, p) => acc + p.fullText.length, 0);
  if (totalTextChars === 0) {
    throw new Error(
      'Este PDF no contiene capa de texto seleccionable (probablemente es un documento escaneado). Ejecuta primero la herramienta OCR PDF.'
    );
  }

  onProgress({ percent: 75, label: 'Construyendo documento Word (.docx) localmente…' });
  const { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } = await import('docx');

  // Compute median font size to infer headings reliably
  const allFontSizes = pages.flatMap((p) => p.lines.map((l) => l.fontSize)).sort((a, b) => a - b);
  const bodySize = allFontSizes[Math.floor(allFontSizes.length / 2)] || 11;

  const children: InstanceType<typeof Paragraph>[] = [];
  pages.forEach((page, pIdx) => {
    if (pIdx > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    for (const line of page.lines) {
      if (line.fontSize >= bodySize * 1.45) {
        children.push(new Paragraph({ text: line.text, heading: HeadingLevel.HEADING_1 }));
      } else if (line.fontSize >= bodySize * 1.2) {
        children.push(new Paragraph({ text: line.text, heading: HeadingLevel.HEADING_2 }));
      } else {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line.text, size: 22 })],
            spacing: { after: 120 },
          })
        );
      }
    }
  });

  const doc = new Document({
    creator: 'PixelForge Studio — PDF Tools (Local)',
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(doc);
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob,
    filename: `${baseName}.docx`,
    format: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Se generó un archivo Word (.docx) editable a partir de ${pages.length} página(s).`,
    warnings: [
      'La conversión local reconstruye texto, saltos de página y encabezados según tamaño tipográfico. Maquetaciones editoriales complejas (múltiples columnas, tablas sin bordes, gráficos vectoriales e imágenes flotantes) no se reproducen de forma idéntica al diseño visual del PDF original.',
    ],
  };
}
