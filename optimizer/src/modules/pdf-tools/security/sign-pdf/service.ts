import { PDFDocument, StandardFonts, rgb } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { sanitizeWinAnsi, uint8ToPdfBlob } from '../../shared/pdfCore';

export interface SignaturePlacement {
  page: number; // 1-based
  xPct: number; // 0..100
  yPct: number; // 0..100 from top
  widthPct: number; // 10..60
  signerLabel?: string;
  includeDate?: boolean;
}

export async function signPdfDocument(
  file: File,
  signaturePngDataUrl: string,
  placement: SignaturePlacement,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  onProgress({ percent: 25, label: 'Cargando documento y rúbrica…' });
  const pdfDoc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  const pages = pdfDoc.getPages();
  const targetPage = pages[Math.max(0, Math.min(pages.length - 1, placement.page - 1))];
  if (!targetPage) throw new Error('Página seleccionada fuera de rango.');

  const base64Part = signaturePngDataUrl.split(',')[1] ?? '';
  const binaryStr = atob(base64Part);
  const pngBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    pngBytes[i] = binaryStr.charCodeAt(i);
  }
  const sigImg = await pdfDoc.embedPng(pngBytes);

  onProgress({ percent: 70, label: `Incrustando firma en página ${placement.page}…` });
  const { width, height } = targetPage.getSize();
  const drawW = (placement.widthPct / 100) * width;
  const drawH = (sigImg.height / sigImg.width) * drawW;
  const x = Math.max(8, Math.min(width - drawW - 8, (placement.xPct / 100) * width - drawW / 2));
  const y = Math.max(22, Math.min(height - drawH - 8, height - (placement.yPct / 100) * height - drawH / 2));

  targetPage.drawImage(sigImg, { x, y, width: drawW, height: drawH });

  if (placement.signerLabel?.trim() || placement.includeDate) {
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const dateStr = new Date().toLocaleDateString('es-ES');
    const caption = sanitizeWinAnsi(
      [placement.signerLabel?.trim(), placement.includeDate ? `Firmado el ${dateStr}` : '']
        .filter(Boolean)
        .join(' · ')
    );
    targetPage.drawText(caption, {
      x,
      y: Math.max(6, y - 12),
      size: 8.5,
      font,
      color: rgb(0.25, 0.3, 0.38),
    });
  }

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-firmado.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pages.length,
    summary: `Firma visual incrustada en la página ${placement.page}.`,
    warnings: [
      'Esta herramienta inserta una firma gráfica/manuscrita visual (e-signature simple). Para firmas criptográficas cualificadas con certificado digital X.509/PKCS#12 se requiere un proveedor PKI certificado.',
    ],
  };
}
