import { useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertExcelToPdf } from './service';
import { useApp } from '../../../../app/AppContext';

export function ExcelToPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [landscape, setLandscape] = useState(true);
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
      const res = await convertExcelToPdf(files[0], { landscape, pageSize }, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-excel-to-pdf',
        toolLabel: 'Excel a PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Hoja de cálculo convertida a PDF.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir el archivo Excel.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR A PDF"
      title="Excel a PDF"
      description="Convierte archivos .xlsx, .xls o .csv en tablas PDF paginadas con SheetJS en tu navegador."
      limitationNote="Extrae valores calculados de todas las hojas y genera tablas limpias con texto seleccionable. Gráficos incrustados, macros y celdas combinadas complejas no se renderizan idénticas a Microsoft Excel."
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
            accept=".xlsx,.xls,.csv"
            acceptLabel="Excel (.xlsx, .xls) · CSV"
            allowedExtensions={['.xlsx', '.xls', '.csv']}
            disabled={busy}
            title="Arrastra tu hoja de cálculo aquí"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="field">
            <label htmlFor="x2p-size">Tamaño de página</label>
            <select
              id="x2p-size"
              className="select"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'A4' | 'Letter')}
            >
              <option value="A4">A4</option>
              <option value="Letter">Carta / Letter</option>
            </select>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Orientación horizontal (recomendado)</b>
              <span>Brinda más espacio para tablas con múltiples columnas.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={landscape}
                onChange={(e) => setLandscape(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileSpreadsheet size={16} />
            {busy ? 'Convirtiendo…' : 'Convertir Excel a PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
