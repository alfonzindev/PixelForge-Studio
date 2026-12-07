import JSZip from 'jszip';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadFilesAsZip(
  items: Array<{ name: string; blob: Blob }>,
  zipFilename = 'pixelforge-imagenes.zip'
): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const item of items) {
    let finalName = item.name;
    const count = usedNames.get(finalName) ?? 0;
    if (count > 0) {
      const dotIndex = finalName.lastIndexOf('.');
      if (dotIndex > 0) {
        finalName = `${finalName.slice(0, dotIndex)}-${count}${finalName.slice(dotIndex)}`;
      } else {
        finalName = `${finalName}-${count}`;
      }
    }
    usedNames.set(item.name, count + 1);
    zip.file(finalName, item.blob);
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, zipFilename);
}
