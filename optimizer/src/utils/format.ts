import type { OutputFormatLabel } from '../types';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${(bytes / 1073741824).toFixed(2)} GB`;
}

export function calcSavingsPercent(originalBytes: number, outputBytes: number): number {
  if (!originalBytes || originalBytes <= 0) return 0;
  const raw = ((originalBytes - outputBytes) / originalBytes) * 100;
  return Math.round(raw * 10) / 10;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function mimeToExtension(format: OutputFormatLabel): string {
  switch (format) {
    case 'image/webp':
      return 'webp';
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/avif':
      return 'avif';
    case 'application/pdf':
      return 'pdf';
    case 'application/zip':
      return 'zip';
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return 'docx';
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return 'pptx';
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return 'xlsx';
    case 'text/markdown':
      return 'md';
    case 'text/plain':
      return 'txt';
    case 'text/html':
      return 'html';
    default:
      return 'bin';
  }
}

export function mimeToLabel(format: OutputFormatLabel): string {
  switch (format) {
    case 'image/webp':
      return 'WebP';
    case 'image/jpeg':
      return 'JPEG';
    case 'image/png':
      return 'PNG';
    case 'image/avif':
      return 'AVIF';
    case 'application/pdf':
      return 'PDF';
    case 'application/zip':
      return 'ZIP';
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return 'DOCX';
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return 'PPTX';
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return 'XLSX';
    case 'text/markdown':
      return 'Markdown';
    case 'text/plain':
      return 'TXT';
    case 'text/html':
      return 'HTML';
    default:
      return 'Archivo';
  }
}

export function buildOutputFileName(
  originalName: string,
  format: OutputFormatLabel,
  prefix = '',
  suffix = '',
  sequenceNumber?: number
): string {
  const base = originalName.replace(/\.[^.]+$/, '');
  const ext = mimeToExtension(format);
  const seq = sequenceNumber !== undefined ? `-${String(sequenceNumber).padStart(3, '0')}` : '';
  return `${prefix}${base}${suffix}${seq}.${ext}`;
}
