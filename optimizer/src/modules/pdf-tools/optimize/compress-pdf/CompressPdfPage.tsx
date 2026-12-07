import { useRef, useState } from 'react';
import { Gauge } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { compressPdfFile, type CompressionMode } from './service';
import { useApp } from '../../../../app/AppContext';

export function CompressPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<CompressionMode>('balanced');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleCompress() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await compressPdfFile(files[0], mode, setProgress, cancelRef.current);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-compress',
        toolLabel: 'Comprimir PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF comprimido localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo comprimir el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="OPTIMIZAR PDF"
      title="Comprimir PDF"
      description="Reduce el peso de tus PDFs mediante limpieza estructural sin pérdida o recompresión rasterizada."
      limitationNote="La optimización estructural conserva el texto seleccionable pero su ahorro depende de objetos redundantes. Los modos Equilibrado y Máxima compresión reducen mucho más el peso en PDFs con fotografías, convirtiendo las páginas a imágenes JPEG optimizadas."
      busy={busy}
      progress={progress}
      onCancel={() => {
        cancelRef.current.cancelled = true;
      }}
      error={error}
      result={result}
    >
      <div className="split-workspace">
        <section className="panel">
          <PdfDropzone
            files={files}
            onFilesChange={(n) => {
              setFiles(n);
              setError(null);
              setResult(null);
            }}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Nivel de compresión</h2>
              <p>Elige el balance adecuado entre peso final y conservación de texto.</p>
            </div>
          </div>

          <div className="preset-grid" style={{ gridTemplateColumns: '1fr' }}>
            <button
              type="button"
              className={`preset-card ${mode === 'structural' ? 'selected' : ''}`}
              onClick={() => setMode('structural')}
            >
              <b>Estructural sin pérdida</b>
              <span>Conserva texto seleccionable y vectores; limpia metadatos y comprime object streams.</span>
            </button>
            <button
              type="button"
              className={`preset-card ${mode === 'balanced' ? 'selected' : ''}`}
              onClick={() => setMode('balanced')}
            >
              <b>Equilibrada (Recomendado para PDFs pesados)</b>
              <span>Recompone páginas a 1.45× y JPEG 76% para reducir drásticamente PDFs con imágenes.</span>
            </button>
            <button
              type="button"
              className={`preset-card ${mode === 'extreme' ? 'selected' : ''}`}
              onClick={() => setMode('extreme')}
            >
              <b>Máxima compresión</b>
              <span>Menor peso posible (1.05× · JPEG 56%), ideal para compartir por correo.</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleCompress}
          >
            <Gauge size={16} />
            {busy ? 'Comprimiendo…' : 'Comprimir PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
