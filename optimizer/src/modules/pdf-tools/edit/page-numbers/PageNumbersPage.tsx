import { useState } from 'react';
import { Hash } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { addPdfPageNumbers, type PageNumberPosition } from './service';
import { useApp } from '../../../../app/AppContext';

export function PageNumbersPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [position, setPosition] = useState<PageNumberPosition>('bottom-center');
  const [template, setTemplate] = useState('Página {n} de {total}');
  const [startPage, setStartPage] = useState(1);
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(10);
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleRun() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await addPdfPageNumbers(
        files[0],
        { position, template, startPage, startNumber, fontSize, margin },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-page-numbers',
        toolLabel: 'Numerar páginas',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Páginas numeradas correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al numerar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Numerar páginas"
      description="Inserta folios o numeración personalizada en encabezados o pies de página."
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
          <div className="field">
            <label htmlFor="pn-pos">Posición</label>
            <select
              id="pn-pos"
              className="select"
              value={position}
              onChange={(e) => setPosition(e.target.value as PageNumberPosition)}
            >
              <option value="bottom-center">Inferior centro</option>
              <option value="bottom-right">Inferior derecha</option>
              <option value="bottom-left">Inferior izquierda</option>
              <option value="top-center">Superior centro</option>
              <option value="top-right">Superior derecha</option>
              <option value="top-left">Superior izquierda</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pn-tpl">Formato (usa {'{n}'} y {'{total}'})</label>
            <input
              id="pn-tpl"
              className="input"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="pn-sp">Empezar en página</label>
              <input
                id="pn-sp"
                className="input"
                type="number"
                min={1}
                value={startPage}
                onChange={(e) => setStartPage(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div className="field">
              <label htmlFor="pn-sn">Número inicial</label>
              <input
                id="pn-sn"
                className="input"
                type="number"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="pn-fs">Tamaño fuente (pt)</label>
              <input
                id="pn-fs"
                className="input"
                type="number"
                min={7}
                max={28}
                value={fontSize}
                onChange={(e) => setFontSize(Math.max(7, Number(e.target.value)))}
              />
            </div>
            <div className="field">
              <label htmlFor="pn-mg">Margen borde (pt)</label>
              <input
                id="pn-mg"
                className="input"
                type="number"
                min={8}
                max={96}
                value={margin}
                onChange={(e) => setMargin(Math.max(8, Number(e.target.value)))}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleRun}
          >
            <Hash size={16} />
            {busy ? 'Aplicando numeración…' : 'Numerar páginas'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
