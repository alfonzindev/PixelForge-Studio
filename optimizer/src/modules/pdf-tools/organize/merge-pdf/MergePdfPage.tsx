import { useRef, useState } from 'react';
import { Layers } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { mergePdfFiles } from './service';
import { useApp } from '../../../../app/AppContext';

export function MergePdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState('documento-unido.pdf');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleMerge() {
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await mergePdfFiles(files, outputName, setProgress, cancelRef.current);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-merge',
        toolLabel: 'Unir PDF',
        originalNames: files.map((f) => f.name),
        totalOriginalSize: res.originalSize,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDFs unidos correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron unir los archivos PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="ORGANIZAR PDF"
      title="Unir PDF"
      description="Combina dos o más archivos PDF en el orden exacto que definas."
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
          <div className="panel-heading">
            <div>
              <h2>Documentos PDF de entrada</h2>
              <p>Arrastra varios archivos y usa las flechas para ordenar la secuencia final.</p>
            </div>
            <span className="step-pill">01</span>
          </div>

          <PdfDropzone
            files={files}
            onFilesChange={(next) => {
              setFiles(next);
              setError(null);
              setResult(null);
            }}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            multiple
            reorderable
            disabled={busy}
            title="Arrastra tus archivos PDF aquí"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Configuración de salida</h2>
              <p>Los archivos se combinarán de arriba hacia abajo.</p>
            </div>
            <span className="step-pill">02</span>
          </div>

          <div className="field">
            <label htmlFor="merge-name">Nombre del archivo resultante</label>
            <input
              id="merge-name"
              className="input"
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              disabled={busy}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length < 2 || busy}
            onClick={handleMerge}
          >
            <Layers size={16} />
            {busy ? 'Uniendo PDFs…' : `Unir ${files.length} archivo(s) PDF`}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
