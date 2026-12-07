const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/bmp',
]);

export function isSupportedImageFile(file: File): boolean {
  if (file.type && ACCEPTED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    return true;
  }
  return /\.(jpe?g|png|webp|avif|gif|bmp)$/i.test(file.name);
}

export function filterImageFiles(list: FileList | File[] | null): File[] {
  if (!list) return [];
  return Array.from(list).filter(isSupportedImageFile);
}

async function readEntryRecursively(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    return new Promise((resolve) => {
      fileEntry.file(
        (file) => resolve(isSupportedImageFile(file) ? [file] : []),
        () => resolve([])
      );
    });
  }

  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const collected: File[] = [];

    const readBatch = (): Promise<FileSystemEntry[]> =>
      new Promise((resolve) => {
        reader.readEntries(
          (entries) => resolve(entries),
          () => resolve([])
        );
      });

    let batch = await readBatch();
    while (batch.length > 0) {
      for (const child of batch) {
        const files = await readEntryRecursively(child);
        collected.push(...files);
      }
      batch = await readBatch();
    }
    return collected;
  }

  return [];
}

/**
 * Extracts image files from a DragEvent, supporting both individual files and dropped folders.
 */
export async function extractDroppedImages(dataTransfer: DataTransfer): Promise<File[]> {
  const items = Array.from(dataTransfer.items || []);
  const entries: FileSystemEntry[] = [];
  for (const item of items) {
    if (typeof item.webkitGetAsEntry === 'function') {
      const entry = item.webkitGetAsEntry();
      if (entry) entries.push(entry);
    }
  }

  if (entries.length > 0) {
    const nested = await Promise.all(entries.map((entry) => readEntryRecursively(entry)));
    return nested.flat();
  }

  return filterImageFiles(dataTransfer.files);
}

export async function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(file);
    const dims = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return dims;
  } catch {
    return { width: 0, height: 0 };
  }
}
