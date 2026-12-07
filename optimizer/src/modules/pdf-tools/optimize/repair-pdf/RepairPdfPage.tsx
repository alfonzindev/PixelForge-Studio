import { useRef, useState } from 'react';
import { Wrench } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { repairPdfFile } from './service';
import { useApp } from '../../../../app/AppContext';

export function RepairPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleRepair() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await repairPdfFile(files[0], setProgress, cancelRef.current);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-repair',
        toolLabel: 'Reparar PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Proceso de reparación completado.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo reparar este archivo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="OPTIMIZAR PDF"
      title="Reparar PDF"
      description="Reconstruye tablas xref dañadas o recupera páginas legibles en un contenedor PDF estándar."
      limitationNote="La reparación local recupera archivos con cabeceras o tablas xref dañadas y archivos truncados parcialmente. Archivos completamente sobrescritos o cifrados sin clave válida no pueden reconstruirse."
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
              <h2>Recuperación en dos fases</h2>
              <p>1) Reconstrucción estructural sin pérdida. 2) Recuperación visual página a página si la estructura es irrecuperable.</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleRepair}
          >
            <Wrench size={16} />
            {busy ? 'Reparando documento…' : 'Analizar y reparar PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
