import { useState } from 'react';
import { FileText } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertWordToPdf } from './service';
import { useApp } from '../../../../app/AppContext';

export function WordToPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter'>('A4');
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
      const res = await convertWordToPdf(files[0], pageSize, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-word-to-pdf',
        toolLabel: 'Word a PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Word convertido a PDF localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir archivo Word.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR A PDF"
      title="Word a PDF"
      description="Convierte archivos .docx en documentos PDF con texto seleccionable directamente en tu navegador."
      limitationNote="Procesa archivos .docx modernos con Mammoth y pdf-lib. Conserva jerarquía de títulos, párrafos, listas y tablas; diseños complejos de Word (cuadros flotantes, SmartArt, fuentes incrustadas o macros) se simplifican a una maquetación editorial limpia."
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
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            acceptLabel="Word (.docx)"
            allowedExtensions={['.docx']}
            disabled={busy}
            title="Arrastra tu documento Word (.docx)"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="field">
            <label htmlFor="w2p-size">Tamaño de página</label>
            <select
              id="w2p-size"
              className="select"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'A4' | 'Letter')}
            >
              <option value="A4">A4</option>
              <option value="Letter">Carta / Letter</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileText size={16} />
            {busy ? 'Convirtiendo…' : 'Convertir Word a PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
