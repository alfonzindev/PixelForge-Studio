import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { extractPdfTextPages, loadPdfJsDocument } from '../../shared/pdfCore';

const STOPWORDS = new Set([
  // Spanish
  'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un', 'para',
  'con', 'no', 'una', 'su', 'al', 'lo', 'como', 'más', 'pero', 'sus', 'le', 'ya', 'o',
  'este', 'sí', 'porque', 'esta', 'entre', 'cuando', 'muy', 'sin', 'sobre', 'también',
  'me', 'hasta', 'hay', 'donde', 'quien', 'desde', 'todo', 'nos', 'durante', 'todos',
  'uno', 'les', 'ni', 'contra', 'otros', 'ese', 'eso', 'ante', 'ellos', 'e', 'esto',
  'mí', 'antes', 'algunos', 'qué', 'unos', 'yo', 'otro', 'otras', 'otra', 'él', 'tanto',
  'esa', 'estos', 'mucho', 'quienes', 'nada', 'muchos', 'cual', 'poco', 'ella', 'estar',
  'estas', 'algunas', 'algo', 'nosotros', 'mi', 'mis', 'tú', 'te', 'ti', 'tu', 'tus',
  'es', 'son', 'fue', 'ser', 'ha', 'han', 'puede', 'pueden', 'cada', 'así',
  // English
  'the', 'be', 'to', 'of', 'and', 'in', 'that', 'have', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say',
  'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are', 'was',
  'were', 'has', 'had', 'can', 'into', 'also', 'than', 'more', 'these', 'those', 'such',
]);

export interface LocalSummaryAnalysis {
  summarySentences: string[];
  keywords: Array<{ term: string; count: number }>;
  wordCount: number;
  pageCount: number;
  estimatedReadingMinutes: number;
  report: PdfProcessResult;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

export async function summarizePdfLocally(
  file: File,
  depth: 'short' | 'medium' | 'detailed',
  onProgress: (p: PdfProcessProgress) => void
): Promise<LocalSummaryAnalysis> {
  onProgress({ percent: 15, label: 'Extrayendo texto localmente con PDF.js…' });
  const pdfDoc = await loadPdfJsDocument(file);
  const pages = await extractPdfTextPages(pdfDoc, (done, tot) => {
    onProgress({
      percent: Math.round(15 + (done / tot) * 55),
      label: `Analizando página ${done} de ${tot}…`,
    });
  });
  await pdfDoc.destroy();

  const fullText = pages.map((p) => p.fullText).join('\n').replace(/\s+/g, ' ').trim();
  if (!fullText) {
    throw new Error(
      'Este PDF no tiene texto seleccionable para resumir. Aplica primero la herramienta OCR PDF.'
    );
  }

  onProgress({ percent: 80, label: 'Calculando relevancia estadística (TF-IDF extractivo local)…' });
  const words = fullText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const estimatedReadingMinutes = Math.max(1, Math.round(wordCount / 210));

  const sentences = fullText
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ0-9])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 28 && s.length <= 420);

  const termFreq = new Map<string, number>();
  const allTokens = tokenize(fullText);
  for (const t of allTokens) {
    termFreq.set(t, (termFreq.get(t) ?? 0) + 1);
  }

  const maxFreq = Math.max(1, ...termFreq.values());
  const keywords = Array.from(termFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([term, count]) => ({ term, count }));

  const targetCount = depth === 'short' ? 4 : depth === 'medium' ? 8 : 14;

  const scored = sentences.map((sentence, index) => {
    const tokens = tokenize(sentence);
    const baseScore =
      tokens.reduce((sum, tok) => sum + (termFreq.get(tok) ?? 0) / maxFreq, 0) /
      Math.max(4, Math.sqrt(tokens.length));
    // Slight lead-position bonus for opening/concluding sentences
    const positionBonus = index < 3 ? 0.18 : 0;
    return { sentence, index, score: baseScore + positionBonus };
  });

  const picked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(targetCount, scored.length))
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence);

  const summarySentences = picked.length > 0 ? picked : [fullText.slice(0, 500)];

  const md = [
    `# Resumen local — ${file.name}`,
    '',
    `- **Páginas:** ${pages.length}`,
    `- **Palabras:** ${wordCount.toLocaleString('es-ES')} (~${estimatedReadingMinutes} min de lectura)`,
    `- **Palabras clave principales:** ${keywords.slice(0, 8).map((k) => k.term).join(', ')}`,
    '',
    '## Ideas principales extraídas',
    '',
    ...summarySentences.map((s) => `- ${s}`),
  ].join('\n');

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const baseName = file.name.replace(/\.pdf$/i, '');
  onProgress({ percent: 100, label: 'Completado' });

  return {
    summarySentences,
    keywords,
    wordCount,
    pageCount: pages.length,
    estimatedReadingMinutes,
    report: {
      blob,
      filename: `${baseName}-resumen.md`,
      format: 'text/markdown',
      originalSize: file.size,
      pageCount: pages.length,
      summary: `Resumen extractivo generado 100% localmente (${summarySentences.length} puntos clave, ${wordCount.toLocaleString('es-ES')} palabras analizadas).`,
    },
  };
}
