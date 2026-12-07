import type { ImageMimeFormat, ImageTransformOptions, ProcessedImageResult } from '../types';
import { buildOutputFileName } from '../utils/format';

interface WorkerResponse {
  id: string;
  ok: boolean;
  blob?: Blob;
  originalWidth?: number;
  originalHeight?: number;
  width?: number;
  height?: number;
  error?: string;
}

let cachedAvifSupport: boolean | null = null;
let sharedWorker: Worker | null = null;
const pendingJobs = new Map<string, { resolve: (v: WorkerResponse) => void; reject: (e: Error) => void }>();

function getWorker(): Worker | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    return null;
  }
  if (!sharedWorker) {
    try {
      sharedWorker = new Worker(new URL('./imageWorker.ts', import.meta.url), { type: 'module' });
      sharedWorker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const res = event.data;
        const job = pendingJobs.get(res.id);
        if (job) {
          pendingJobs.delete(res.id);
          job.resolve(res);
        }
      };
      sharedWorker.onerror = () => {
        for (const [, job] of pendingJobs) {
          job.reject(new Error('Worker falló'));
        }
        pendingJobs.clear();
        sharedWorker?.terminate();
        sharedWorker = null;
      };
    } catch {
      return null;
    }
  }
  return sharedWorker;
}

export async function detectAvifEncodeSupport(): Promise<boolean> {
  if (cachedAvifSupport !== null) return cachedAvifSupport;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/avif', 0.8)
    );
    cachedAvifSupport = Boolean(blob && blob.type === 'image/avif');
  } catch {
    cachedAvifSupport = false;
  }
  return cachedAvifSupport;
}

function buildFilterString(adj?: ImageTransformOptions['adjustments']): string {
  if (!adj) return 'none';
  const parts: string[] = [];
  if (adj.brightness !== 100) parts.push(`brightness(${adj.brightness}%)`);
  if (adj.contrast !== 100) parts.push(`contrast(${adj.contrast}%)`);
  if (adj.saturation !== 100) parts.push(`saturate(${adj.saturation}%)`);
  if (adj.grayscale > 0) parts.push(`grayscale(${adj.grayscale}%)`);
  if (adj.sepia > 0) parts.push(`sepia(${adj.sepia}%)`);
  if (adj.blur > 0) parts.push(`blur(${adj.blur}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function computeTargetDimensions(
  srcW: number,
  srcH: number,
  options: ImageTransformOptions
): { width: number; height: number } {
  const keepRatio = options.keepAspectRatio !== false;
  const allowUpscale = options.allowUpscale === true;

  if (options.scalePercent && options.scalePercent > 0) {
    const scale = options.scalePercent / 100;
    return {
      width: Math.max(1, Math.round(srcW * scale)),
      height: Math.max(1, Math.round(srcH * scale)),
    };
  }

  if (options.exactWidth || options.exactHeight) {
    if (!keepRatio && options.exactWidth && options.exactHeight) {
      return {
        width: Math.max(1, Math.round(options.exactWidth)),
        height: Math.max(1, Math.round(options.exactHeight)),
      };
    }
    const targetW = options.exactWidth ?? Math.round((srcW * (options.exactHeight ?? srcH)) / srcH);
    const targetH = options.exactHeight ?? Math.round((srcH * (options.exactWidth ?? srcW)) / srcW);
    if (keepRatio) {
      const ratio = Math.min(targetW / srcW, targetH / srcH);
      const effective = allowUpscale ? ratio : Math.min(1, ratio);
      return {
        width: Math.max(1, Math.round(srcW * effective)),
        height: Math.max(1, Math.round(srcH * effective)),
      };
    }
    return { width: Math.max(1, targetW), height: Math.max(1, targetH) };
  }

  const maxW = options.maxWidth ?? srcW;
  const maxH = options.maxHeight ?? srcH;

  if (!keepRatio) {
    return {
      width: Math.max(1, allowUpscale ? maxW : Math.min(srcW, maxW)),
      height: Math.max(1, allowUpscale ? maxH : Math.min(srcH, maxH)),
    };
  }

  const ratio = Math.min(maxW / srcW, maxH / srcH);
  const clampedRatio = allowUpscale ? ratio : Math.min(1, ratio);
  return {
    width: Math.max(1, Math.round(srcW * clampedRatio)),
    height: Math.max(1, Math.round(srcH * clampedRatio)),
  };
}

async function processOnMainThread(
  file: File,
  options: ImageTransformOptions
): Promise<{
  blob: Blob;
  originalWidth: number;
  originalHeight: number;
  width: number;
  height: number;
}> {
  const bitmap = await createImageBitmap(file);
  const originalWidth = bitmap.width;
  const originalHeight = bitmap.height;

  const cropX = options.crop ? Math.round(options.crop.x * originalWidth) : 0;
  const cropY = options.crop ? Math.round(options.crop.y * originalHeight) : 0;
  const cropW = options.crop
    ? Math.max(1, Math.round(options.crop.width * originalWidth))
    : originalWidth;
  const cropH = options.crop
    ? Math.max(1, Math.round(options.crop.height * originalHeight))
    : originalHeight;

  const rotDeg = ((options.rotateDeg ?? 0) % 360 + 360) % 360;
  const isRightAngleSwap = rotDeg === 90 || rotDeg === 270;
  const baseW = isRightAngleSwap ? cropH : cropW;
  const baseH = isRightAngleSwap ? cropW : cropH;

  const { width: targetW, height: targetH } = computeTargetDimensions(baseW, baseH, options);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { alpha: options.format !== 'image/jpeg' });
  if (!ctx) {
    bitmap.close();
    throw new Error('El navegador no pudo inicializar el lienzo de imagen.');
  }

  if (options.format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = buildFilterString(options.adjustments);

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  if (rotDeg !== 0) {
    ctx.rotate((rotDeg * Math.PI) / 180);
  }
  ctx.scale(options.flipHorizontal ? -1 : 1, options.flipVertical ? -1 : 1);

  const drawW = isRightAngleSwap ? targetH : targetW;
  const drawH = isRightAngleSwap ? targetW : targetH;
  ctx.drawImage(bitmap, cropX, cropY, cropW, cropH, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
  bitmap.close();

  const quality = Math.min(1, Math.max(0.1, options.quality / 100));
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('El navegador no pudo codificar el formato seleccionado.'))),
      options.format,
      options.format === 'image/png' ? undefined : quality
    )
  );

  return { blob, originalWidth, originalHeight, width: targetW, height: targetH };
}

export async function processImageFile(
  file: File,
  options: ImageTransformOptions
): Promise<ProcessedImageResult> {
  const startedAt = performance.now();
  const id = crypto.randomUUID();
  const originalUrl = URL.createObjectURL(file);

  let effectiveFormat: ImageMimeFormat = options.format;
  if (effectiveFormat === 'image/avif') {
    const supported = await detectAvifEncodeSupport();
    if (!supported) {
      return {
        id,
        originalName: file.name,
        outputName: file.name,
        originalSize: file.size,
        outputSize: 0,
        originalWidth: 0,
        originalHeight: 0,
        width: 0,
        height: 0,
        format: effectiveFormat,
        status: 'error',
        error: 'Este navegador no soporta codificación AVIF nativa. Prueba WebP o JPEG.',
        originalUrl,
        outputUrl: '',
        outputBlob: new Blob(),
        durationMs: Math.round(performance.now() - startedAt),
      };
    }
  }

  try {
    let encoded: {
      blob: Blob;
      originalWidth: number;
      originalHeight: number;
      width: number;
      height: number;
    } | null = null;

    const worker = getWorker();
    // Use Web Worker when available and no CSS filter string incompatibilities exist
    if (worker) {
      try {
        const res = await new Promise<WorkerResponse>((resolve, reject) => {
          pendingJobs.set(id, { resolve, reject });
          worker.postMessage({ id, file, options });
        });
        if (res.ok && res.blob) {
          encoded = {
            blob: res.blob,
            originalWidth: res.originalWidth ?? 0,
            originalHeight: res.originalHeight ?? 0,
            width: res.width ?? 0,
            height: res.height ?? 0,
          };
        }
      } catch {
        // fallback cleanly to main thread canvas
      }
    }

    if (!encoded) {
      encoded = await processOnMainThread(file, options);
    }

    const outputName = buildOutputFileName(
      file.name,
      effectiveFormat,
      options.renamePrefix ?? '',
      options.renameSuffix ?? '',
      options.sequenceNumber
    );
    const outputUrl = URL.createObjectURL(encoded.blob);

    return {
      id,
      originalName: file.name,
      outputName,
      originalSize: file.size,
      outputSize: encoded.blob.size,
      originalWidth: encoded.originalWidth,
      originalHeight: encoded.originalHeight,
      width: encoded.width,
      height: encoded.height,
      format: effectiveFormat,
      status: 'done',
      originalUrl,
      outputUrl,
      outputBlob: encoded.blob,
      durationMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  } catch (err) {
    return {
      id,
      originalName: file.name,
      outputName: file.name,
      originalSize: file.size,
      outputSize: 0,
      originalWidth: 0,
      originalHeight: 0,
      width: 0,
      height: 0,
      format: effectiveFormat,
      status: 'error',
      error: err instanceof Error ? err.message : 'Error inesperado al procesar la imagen.',
      originalUrl,
      outputUrl: '',
      outputBlob: new Blob(),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }
}
