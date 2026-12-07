import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToExcel } from './service';
import { useApp } from '../../../../app/AppContext';

export function PdfToExcelPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleConvert() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await convertPdfToExcel(files[0], setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-excel',
        toolLabel: 'PDF a Excel (.xlsx)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Libro Excel (.xlsx) generado localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir PDF a Excel.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a Excel"
      description="Extrae tablas y filas alineadas de tu PDF hacia un archivo Excel (.xlsx) mediante SheetJS."
      limitationNote="Agrupa elementos textuales por coordenadas horizontales y verticales, creando una hoja por página. Tablas escaneadas o con celdas combinadas complejas pueden requerir revisión manual posterior."
      busy={busy}
      progress={progress}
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
              <h2>Extracción tabular local</h2>
              <p>Cada página del PDF se guarda en una pestaña independiente del archivo .xlsx.</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileSpreadsheet size={16} />
            {busy ? 'Extrayendo tablas…' : 'Convertir PDF a Excel'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
