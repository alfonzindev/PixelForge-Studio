import { useState } from 'react';
import { FileText } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToWord } from './service';
import { useApp } from '../../../../app/AppContext';

export function PdfToWordPage() {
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
      const res = await convertPdfToWord(files[0], setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-word',
        toolLabel: 'PDF a Word (.docx)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Documento .docx generado localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir PDF a Word.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a Word"
      description="Convierte el contenido de un PDF con texto en un documento Word (.docx) editable en tu navegador."
      limitationNote="Extrae texto, párrafos, encabezados estimados y saltos de página de forma local. No reproduce con exactitud diseños gráficos complejos, columnas tipo revista ni vectores; para PDFs escaneados, aplica primero OCR PDF."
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
              <h2>Exportación a DOCX</h2>
              <p>Generado 100% en tu dispositivo mediante PDF.js y la biblioteca docx.</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileText size={16} />
            {busy ? 'Generando Word (.docx)…' : 'Convertir PDF a Word'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
