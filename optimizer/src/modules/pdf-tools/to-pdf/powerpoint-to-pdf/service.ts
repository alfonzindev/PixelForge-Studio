import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob, wrapTextToWidth } from '../../shared/pdfCore';

export async function convertPowerPointToPdf(
  file: File,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 15, label: 'Descomprimiendo presentación .pptx localmente…' });
  const zip = await JSZip.loadAsync(await file.arrayBuffer());

  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml$/i)?.[1] ?? '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml$/i)?.[1] ?? '0', 10);
      return na - nb;
    });

  if (slidePaths.length === 0) {
    throw new Error('No se encontraron diapositivas válidas dentro del archivo .pptx.');
  }

  const pdfDoc = await PDFDocument.create();
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const parser = new DOMParser();

  // Widescreen 16:9 slide geometry (pt)
  const slideW = 960;
  const slideH = 540;

  for (let i = 0; i < slidePaths.length; i++) {
    onProgress({
      percent: Math.round(20 + ((i + 1) / slidePaths.length) * 70),
      label: `Procesando diapositiva ${i + 1} de ${slidePaths.length}…`,
    });

    const xmlStr = await zip.files[slidePaths[i]].async('string');
    const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
    const paragraphs: string[] = [];

    const pNodes = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
    for (const pNode of pNodes) {
      const tNodes = Array.from(pNode.getElementsByTagNameNS('*', 't'));
      const text = tNodes.map((n) => n.textContent ?? '').join('').trim();
      if (text) paragraphs.push(text);
    }

    const page = pdfDoc.addPage([slideW, slideH]);
    // Subtle slide header bar
    page.drawRectangle({ x: 0, y: slideH - 54, width: slideW, height: 54, color: rgb(0.08, 0.14, 0.23) });
    page.drawText(sanitizeWinAnsi(`Diapositiva ${i + 1} / ${slidePaths.length}`), {
      x: slideW - 140,
      y: slideH - 33,
      size: 11,
      font: regular,
      color: rgb(0.7, 0.8, 0.92),
    });

    const title = paragraphs[0] || `Diapositiva ${i + 1}`;
    page.drawText(sanitizeWinAnsi(title).slice(0, 75), {
      x: 42,
      y: slideH - 36,
      size: 18,
      font: bold,
      color: rgb(1, 1, 1),
    });

    let cursorY = slideH - 94;
    const bodyItems = paragraphs.slice(1);
    for (const item of bodyItems) {
      const wrapped = wrapTextToWidth(`* ${item}`, regular, 14, slideW - 92);
      for (const line of wrapped) {
        if (cursorY < 40) break;
        page.drawText(line, {
          x: 46,
          y: cursorY,
          size: 14,
          font: regular,
          color: rgb(0.14, 0.19, 0.27),
        });
        cursorY -= 22;
      }
      cursorY -= 8;
    }
  }

  onProgress({ percent: 95, label: 'Guardando PDF 16:9…' });
  const bytes = await pdfDoc.save({ useObjectStreams: true });
  const baseName = file.name.replace(/\.pptx$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: slidePaths.length,
    summary: `${slidePaths.length} diapositiva(s) extraídas localmente en formato panorámico 16:9.`,
    warnings: [
      'La lectura local de .pptx extrae el texto y la estructura de cada diapositiva en una plantilla limpia 16:9. Temas maestros, SmartArt, animaciones y vectores propios de PowerPoint no se reproducen 1:1 en el navegador.',
    ],
  };
}
