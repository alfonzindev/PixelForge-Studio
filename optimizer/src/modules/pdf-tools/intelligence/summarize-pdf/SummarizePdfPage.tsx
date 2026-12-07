import { useState } from 'react';
import { Brain, Copy } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress } from '../../shared/types';
import { summarizePdfLocally, type LocalSummaryAnalysis } from './service';
import { useApp } from '../../../../app/AppContext';

export function SummarizePdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [depth, setDepth] = useState<'short' | 'medium' | 'detailed'>('medium');
  const [analysis, setAnalysis] = useState<LocalSummaryAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSummarize() {
    if (!files[0]) return;
    setError(null);
    setAnalysis(null);
    setBusy(true);
    try {
      const res = await summarizePdfLocally(files[0], depth, setProgress);
      setAnalysis(res);
      await recordPdfProcessRun({
        tool: 'pdf-summarize',
        toolLabel: 'Resumir PDF (Local NLP)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.report.filename,
        outputBlob: res.report.blob,
        format: res.report.format,
        pageCount: res.pageCount,
      });
      notify('Resumen extractivo local completado.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al resumir el documento.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="PDF INTELLIGENCE"
      title="Resumir PDF"
      description="Analiza el documento localmente con NLP extractivo (TF-IDF + relevancia posicional) sin enviar texto a APIs externas."
      limitationNote="Este módulo ejecuta resumen extractivo determinístico 100% en tu navegador (selecciona las oraciones más representativas y términos clave). La redacción abstractiva/generativa libre requiere descargar un modelo LLM local adicional (ej. WebLLM / ONNX WebGPU) que no se incluye por defecto para mantener la aplicación ligera."
      busy={busy}
      progress={progress}
      error={error}
      result={analysis?.report ?? null}
    >
      <div className="split-workspace">
        <section className="panel">
          <PdfDropzone
            files={files}
            onFilesChange={(n) => {
              setFiles(n);
              setError(null);
              setAnalysis(null);
            }}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="field">
            <label htmlFor="sum-depth">Nivel de detalle del resumen</label>
            <select
              id="sum-depth"
              className="select"
              value={depth}
              onChange={(e) => setDepth(e.target.value as 'short' | 'medium' | 'detailed')}
            >
              <option value="short">Breve (4 ideas clave)</option>
              <option value="medium">Equilibrado (8 ideas clave)</option>
              <option value="detailed">Detallado (14 ideas clave)</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleSummarize}
          >
            <Brain size={16} />
            {busy ? 'Analizando documento…' : 'Generar resumen local'}
          </button>
        </section>
      </div>

      {analysis && (
        <section className="panel" style={{ marginTop: 18 }}>
          <div className="panel-heading">
            <div>
              <h2>Resumen extractivo ({analysis.wordCount.toLocaleString('es-ES')} palabras · ~{analysis.estimatedReadingMinutes} min)</h2>
              <p>Oraciones de mayor densidad informativa en orden narrativo.</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(analysis.summarySentences.join('\n\n'));
                notify('Resumen copiado al portapapeles.', 'success');
              }}
            >
              <Copy size={14} /> Copiar
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
            {analysis.keywords.map((k) => (
              <span className="pill sky" key={k.term}>
                {k.term} ({k.count})
              </span>
            ))}
          </div>

          <ul style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, lineHeight: 1.65 }}>
            {analysis.summarySentences.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </section>
      )}
    </PdfToolShell>
  );
}
