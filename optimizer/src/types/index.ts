export type ImageMimeFormat =
  | 'image/webp'
  | 'image/jpeg'
  | 'image/png'
  | 'image/avif';

export type OutputFormatLabel =
  | ImageMimeFormat
  | 'application/pdf'
  | 'application/zip'
  | 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  | 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  | 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  | 'text/markdown'
  | 'text/plain'
  | 'text/html';

export type ToolId =
  | 'dashboard'
  | 'optimizer'
  | 'converter'
  | 'resizer'
  | 'compressor'
  | 'editor'
  | 'batch'
  | 'history'
  | 'favorites'
  | 'preferences'
  | 'account'
  | 'pdf-tools'
  | 'pdf-merge'
  | 'pdf-split'
  | 'pdf-extract'
  | 'pdf-remove'
  | 'pdf-reorder'
  | 'pdf-compress'
  | 'pdf-repair'
  | 'pdf-ocr'
  | 'pdf-images-to-pdf'
  | 'pdf-word-to-pdf'
  | 'pdf-excel-to-pdf'
  | 'pdf-powerpoint-to-pdf'
  | 'pdf-html-to-pdf'
  | 'pdf-to-jpg'
  | 'pdf-to-word'
  | 'pdf-to-powerpoint'
  | 'pdf-to-excel'
  | 'pdf-to-pdfa'
  | 'pdf-to-markdown'
  | 'pdf-rotate'
  | 'pdf-page-numbers'
  | 'pdf-watermark'
  | 'pdf-crop'
  | 'pdf-edit'
  | 'pdf-forms'
  | 'pdf-protect'
  | 'pdf-unlock'
  | 'pdf-sign'
  | 'pdf-redact'
  | 'pdf-compare'
  | 'pdf-summarize'
  | 'pdf-translate';

export interface ImageTransformOptions {
  format: ImageMimeFormat;
  quality: number; // 10 - 100
  maxWidth?: number;
  maxHeight?: number;
  exactWidth?: number;
  exactHeight?: number;
  scalePercent?: number;
  keepAspectRatio?: boolean;
  allowUpscale?: boolean;
  rotateDeg?: number;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  crop?: {
    x: number; // 0..1 normalized
    y: number; // 0..1 normalized
    width: number; // 0..1 normalized
    height: number; // 0..1 normalized
  };
  adjustments?: {
    brightness: number; // 100 = normal
    contrast: number; // 100 = normal
    saturation: number; // 100 = normal
    grayscale: number; // 0..100
    sepia: number; // 0..100
    blur: number; // 0..10 px
  };
  renamePrefix?: string;
  renameSuffix?: string;
  sequenceNumber?: number;
}

export interface QueuedImageItem {
  id: string;
  file: File;
  relativePath?: string;
  previewUrl: string;
  width?: number;
  height?: number;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  error?: string;
}

export interface ProcessedImageResult {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  originalWidth: number;
  originalHeight: number;
  width: number;
  height: number;
  format: ImageMimeFormat;
  status: 'done' | 'error';
  error?: string;
  originalUrl: string;
  outputUrl: string;
  outputBlob: Blob;
  durationMs: number;
}

export interface HistoryFileSummary {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  format: OutputFormatLabel;
  hasLocalBlob: boolean;
}

export interface ProcessHistoryRecord {
  id: string;
  createdAt: string;
  tool: ToolId;
  toolLabel: string;
  category?: 'image' | 'pdf';
  fileCount: number;
  totalOriginalSize: number;
  totalOutputSize: number;
  savingsPercent: number;
  format: OutputFormatLabel;
  quality: number;
  files: HistoryFileSummary[];
}

export interface FavoriteItem {
  id: string;
  kind: 'tool' | 'preset';
  title: string;
  description: string;
  tool: ToolId;
  createdAt: string;
  config?: Partial<ImageTransformOptions>;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  defaultFormat: ImageMimeFormat;
  defaultQuality: number;
  defaultMaxWidth: number;
  defaultMaxHeight: number;
  keepAspectRatio: boolean;
  autoZipThreshold: number;
  filenameSuffix: string;
  keepTemporaryLocalBlobs: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  plan: 'free' | 'pro' | 'enterprise';
  status: 'active' | 'suspended' | 'deactivated';
  createdAt: string;
  authProvider: 'demo' | 'firebase';
}

export type AdPlacement = 'landing_banner' | 'workspace_sidebar' | 'dashboard_card';

export interface PublicAdCampaign {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  targetUrl?: string;
  placement: AdPlacement;
  active: boolean;
  startDate?: string;
  endDate?: string;
}
