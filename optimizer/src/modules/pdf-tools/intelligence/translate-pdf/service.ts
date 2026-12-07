import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  buildPaginatedPdfFromBlocks,
  extractPdfTextPages,
  loadPdfJsDocument,
  uint8ToPdfBlob,
  type DocumentBlock,
} from '../../shared/pdfCore';

export interface TranslatedSegment {
  id: string;
  pageNumber: number;
  source: string;
  translated: string;
  engine: 'browser-on-device' | 'manual-offline';
}

interface BrowserTranslatorInstance {
  translate: (text: string) => Promise<string>;
  destroy?: () => void;
}

interface BrowserTranslatorApi {
  availability?: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<string>;
  create: (opts: { sourceLanguage: string; targetLanguage: string }) => Promise<BrowserTranslatorInstance>;
}

export function detectBrowserOnDeviceTranslator(): BrowserTranslatorApi | null {
  const g = globalThis as unknown as { Translator?: BrowserTranslatorApi };
  if (g.Translator && typeof g.Translator.create === 'function') {
    return g.Translator;
  }
  return null;
}

export async function extractAndTranslatePdfLocally(
  file: File,
  sourceLang: string,
  targetLang: string,
  onProgress: (p: PdfProcessProgress) => void
): Promise<{
  segments: TranslatedSegment[];
  usedOnDeviceModel: boolean;
  pageCount: number;
}> {
  onProgress({ percent: 15, label: 'Extrayendo párrafos del PDF localmente…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const pages = await extractPdfTextPages(pdfDoc, (done, tot) => {
    onProgress({
      percent: Math.round(15 + (done / tot) * 35),
      label: `Extrayendo página ${done} de ${tot}…`,
    });
  });
  await pdfDoc.destroy();

  const rawSegments: Array<{ pageNumber: number; text: string }> = [];
  for (const page of pages) {
    // Group adjacent lines into concise paragraphs
    let buffer = '';
    for (const line of page.lines) {
      if (buffer.length > 260 || (buffer && /[.!?:]$/.test(buffer))) {
        rawSegments.push({ pageNumber: page.pageNumber, text: buffer.trim() });
        buffer = line.text;
      } else {
        buffer = buffer ? `${buffer} ${line.text}` : line.text;
      }
    }
    if (buffer.trim()) rawSegments.push({ pageNumber: page.pageNumber, text: buffer.trim() });
  }

  if (rawSegments.length === 0) {
    throw new Error('No se encontró texto seleccionable en este PDF. Aplica primero OCR PDF.');
  }

  // Try browser's native on-device Translator API (100% local, zero external API calls)
  let translator: BrowserTranslatorInstance | null = null;
  const api = detectBrowserOnDeviceTranslator();
  if (api) {
    try {
      onProgress({ percent: 55, label: 'Iniciando traductor neuronal local del navegador…' });
      translator = await api.create({ sourceLanguage: sourceLang, targetLanguage: targetLang });
    } catch {
      translator = null;
    }
  }

  const segments: TranslatedSegment[] = [];
  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    if (translator) {
      onProgress({
        percent: Math.round(58 + ((i + 1) / rawSegments.length) * 40),
        label: `Traduciendo localmente segmento ${i + 1} de ${rawSegments.length}…`,
      });
      const out = await translator.translate(seg.text);
      segments.push({
        id: crypto.randomUUID(),
        pageNumber: seg.pageNumber,
        source: seg.text,
        translated: out,
        engine: 'browser-on-device',
      });
    } else {
      segments.push({
        id: crypto.randomUUID(),
        pageNumber: seg.pageNumber,
        source: seg.text,
        translated: seg.text,
        engine: 'manual-offline',
      });
    }
  }

  translator?.destroy?.();
  onProgress({ percent: 100, label: 'Completado' });
  return {
    segments,
    usedOnDeviceModel: Boolean(translator),
    pageCount: pages.length,
  };
}

export async function exportTranslatedSegmentsAsPdf(
  originalFile: File,
  segments: TranslatedSegment[],
  targetLang: string
): Promise<PdfProcessResult> {
  const blocks: DocumentBlock[] = [];
  let currentPage = -1;

  for (const seg of segments) {
    if (seg.pageNumber !== currentPage) {
      if (currentPage !== -1) blocks.push({ type: 'pageBreak' });
      blocks.push({ type: 'h3', text: `Página ${seg.pageNumber}` });
      currentPage = seg.pageNumber;
    }
    blocks.push({ type: 'paragraph', text: seg.translated });
  }

  const baseName = originalFile.name.replace(/\.pdf$/i, '');
  const { bytes, pageCount } = await buildPaginatedPdfFromBlocks({
    title: `${baseName} (${targetLang})`,
    blocks,
  });

  return {
    blob: uint8ToPdfBlob(bytes),
    filename: `${baseName}-${targetLang}.pdf`,
    format: 'application/pdf',
    originalSize: originalFile.size,
    pageCount,
    summary: `Documento traducido exportado a PDF (${pageCount} páginas).`,
  };
}
