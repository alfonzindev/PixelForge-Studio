import { PDFDocument } from '@cantoo/pdf-lib';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { uint8ToPdfBlob } from '../../shared/pdfCore';

export interface ProtectPdfOptions {
  userPassword: string;
  ownerPassword: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
  allowAnnotating: boolean;
  algorithm: 'AES-256' | 'AES-128';
}

export async function protectPdfFile(
  file: File,
  options: ProtectPdfOptions,
  onProgress: (p: PdfProcessProgress) => void
): Promise<PdfProcessResult> {
  if (!options.userPassword.trim()) {
    throw new Error('Define una contraseña de apertura para proteger el PDF.');
  }

  onProgress({ percent: 25, label: 'Cargando documento PDF…' });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdfDoc = await PDFDocument.load(bytes);

  onProgress({ percent: 65, label: `Cifrando localmente con ${options.algorithm}…` });
  pdfDoc.encrypt({
    userPassword: options.userPassword,
    ownerPassword: options.ownerPassword.trim() || options.userPassword,
    algorithm: options.algorithm,
    permissions: {
      printing: options.allowPrinting ? 'highResolution' : false,
      copying: options.allowCopying,
      modifying: options.allowModifying,
      annotating: options.allowAnnotating,
      fillingForms: options.allowAnnotating,
      contentAccessibility: true,
      documentAssembly: options.allowModifying,
    },
  });

  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  onProgress({ percent: 100, label: 'Completado' });
  const baseName = file.name.replace(/\.pdf$/i, '');

  return {
    blob: uint8ToPdfBlob(outBytes),
    filename: `${baseName}-protegido.pdf`,
    format: 'application/pdf',
    originalSize: file.size,
    pageCount: pdfDoc.getPageCount(),
    summary: `PDF cifrado con ${options.algorithm} mediante Web Crypto API local. Se solicitará la contraseña para abrir el archivo.`,
  };
}
