import type { ImageTransformOptions } from '../types';

interface WorkerRequest {
  id: string;
  file: File;
  options: ImageTransformOptions;
}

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

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, file, options } = event.data;

  try {
    if (typeof OffscreenCanvas === 'undefined') {
      throw new Error('OFFSCREEN_UNSUPPORTED');
    }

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

    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext('2d', { alpha: options.format !== 'image/jpeg' });
    if (!ctx) {
      bitmap.close();
      throw new Error('No se pudo inicializar el contexto gráfico OffscreenCanvas.');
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
    const blob = await canvas.convertToBlob({
      type: options.format,
      quality: options.format === 'image/png' ? undefined : quality,
    });

    if (!blob || blob.size === 0 || (options.format === 'image/avif' && blob.type !== 'image/avif')) {
      throw new Error('FORMAT_UNSUPPORTED_IN_WORKER');
    }

    const response: WorkerResponse = {
      id,
      ok: true,
      blob,
      originalWidth,
      originalHeight,
      width: targetW,
      height: targetH,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      id,
      ok: false,
      error: err instanceof Error ? err.message : 'Error de procesamiento en worker',
    };
    self.postMessage(response);
  }
};
