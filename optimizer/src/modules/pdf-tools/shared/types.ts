import type { OutputFormatLabel, ToolId } from '../../../types';

export type PdfCategoryId =
  | 'organize'
  | 'optimize'
  | 'to-pdf'
  | 'from-pdf'
  | 'edit'
  | 'security'
  | 'intelligence';

export interface PdfCategoryMeta {
  id: PdfCategoryId;
  label: string;
  description: string;
  accent: 'sky' | 'emerald' | 'violet' | 'amber' | 'danger';
}

export interface PdfToolDescriptor {
  id: ToolId;
  slug: string;
  route: string;
  title: string;
  shortDescription: string;
  category: PdfCategoryId;
  accepts: string;
  keywords: string[];
  badge?: string;
}

export interface PdfProcessProgress {
  percent: number;
  label: string;
}

export interface PdfProcessResult {
  blob: Blob;
  filename: string;
  format: OutputFormatLabel;
  originalSize: number;
  pageCount?: number;
  summary?: string;
  warnings?: string[];
  previewText?: string;
}

export interface CancelToken {
  cancelled: boolean;
}
