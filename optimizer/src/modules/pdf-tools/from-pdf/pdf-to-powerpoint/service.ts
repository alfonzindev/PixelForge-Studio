import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  extractPdfTextPages,
  loadPdfJsDocument,
  renderPdfPageToCanvas,
} from '../../shared/pdfCore';

export type PptxExportMode = 'visual-slides' | 'editable-text';

export async function convertPdfToPowerPoint(
  file: File,
  mode: PptxExportMode,
  onProgress: (p: PdfProcessProgress) => void,
  cancelToken: CancelToken
): Promise<PdfProcessResult> {
  onProgress({ percent: 10, label: 'Cargando PDF y generador PowerPoint (.pptx)…' });
  const PptxGenJS = (await import('pptxgenjs')).default;
  const pdfDoc = await loadPdfJsDocument(file);
  const total = pdfDoc.numPages;

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'PixelForge Studio (Local)';
  pptx.title = file.name.replace(/\.pdf$/i, '');

  try {
    if (mode === 'visual-slides') {
      const textPages = await extractPdfTextPages(pdfDoc);
      for (let p = 1; p <= total; p++) {
        if (cancelToken.cancelled) throw new Error('Conversión cancelada.');
        onProgress({
          percent: Math.round(15 + (p / total) * 75),
          label: `Renderizando diapositiva ${p} de ${total}…`,
        });
        const canvas = await renderPdfPageToCanvas(pdfDoc, p, 1.8);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        const slide = pptx.addSlide();
        slide.addImage({
          data: dataUrl,
          x: 0.25,
          y: 0.2,
          w: 9.5,
          h: 5.2,
          sizing: { type: 'contain', w: 9.5, h: 5.2 },
        });
        const notes = textPages[p - 1]?.fullText;
        if (notes) slide.addNotes(notes);
      }
    } else {
      const textPages = await extractPdfTextPages(pdfDoc, (done, tot) => {
        onProgress({
          percent: Math.round(15 + (done / tot) * 70),
          label: `Extrayendo texto de diapositiva ${done} de ${tot}…`,
        });
      });

      for (const page of textPages) {
        if (cancelToken.cancelled) throw new Error('Conversión cancelada.');
        const slide = pptx.addSlide();
        const heading = page.lines[0]?.text || `Página ${page.pageNumber}`;
        const bodyLines = page.lines.slice(1).map((l) => l.text);

        slide.addText(heading, {
          x: 0.5,
          y: 0.35,
          w: 9,
          h: 0.7,
          fontSize: 22,
          bold: true,
          color: '17243A',
        });

        if (bodyLines.length > 0) {
          slide.addText(
            bodyLines.slice(0, 14).map((txt) => ({ text: `${txt}\n`, options: { bullet: true } })),
            {
              x: 0.5,
              y: 1.2,
              w: 9,
              h: 4.1,
              fontSize: 13,
              color: '334155',
              valign: 'top',
            }
          );
        }
      }
    }
  } finally {
    await pdfDoc.destroy();
  }

  onProgress({ percent: 94, label: 'Empaquetando archivo .pptx…' });
  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob,
    filename: `${baseName}.pptx`,
    format: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    originalSize: file.size,
    pageCount: total,
    summary: `Presentación PowerPoint (.pptx) generada con ${total} diapositiva(s) en modo ${
      mode === 'visual-slides' ? 'fidelidad visual + notas' : 'texto editable'
    }.`,
    warnings: [
      mode === 'visual-slides'
        ? 'El modo fidelidad visual conserva exactamente la apariencia de cada página como imagen y coloca el texto extraído en las notas del orador.'
        : 'El modo texto editable reconstruye títulos y viñetas editables, pero no conserva gráficos, fondos ni posicionamiento libre del PDF original.',
    ],
  };
}
