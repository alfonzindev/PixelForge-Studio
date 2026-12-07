import { useState } from 'react';
import { FileArchive } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToPdfA } from './service';
import { useApp } from '../../../../app/AppContext';

export function PdfToPdfaPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [conformance, setConformance] = useState<'1B' | '2B'>('2B');
  const [flattenForms, setFlattenForms] = useState(true);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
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
      const res = await convertPdfToPdfA(
        files[0],
        { conformance, flattenForms, title, author },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-pdfa',
        toolLabel: `PDF a PDF/A-${conformance.toLowerCase()}`,
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Archivo preparado para preservación PDF/A.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar PDF/A.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a PDF/A"
      description="Prepara documentos para archivado a largo plazo con metadatos XMP PDF/A, perfil sRGB y aplanado de formularios."
      limitationNote="Agrega identificación XMP PDF/A-1b/2b, OutputIntent sRGB y aplana formularios interactivos. Si el PDF original contiene fuentes no incrustadas o espacios de color CMYK complejos, valida la conformidad estricta ISO 19005 con VeraPDF antes de entregas legales."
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
            <label htmlFor="pdfa-level">Nivel de perfil PDF/A</label>
            <select
              id="pdfa-level"
              className="select"
              value={conformance}
              onChange={(e) => setConformance(e.target.value as '1B' | '2B')}
            >
              <option value="2B">PDF/A-2b (Recomendado · soporta object streams)</option>
              <option value="1B">PDF/A-1b (Máxima compatibilidad heredada)</option>
            </select>
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="pdfa-title">Título XMP (opcional)</label>
              <input
                id="pdfa-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre del documento"
              />
            </div>
            <div className="field">
              <label htmlFor="pdfa-author">Autor XMP (opcional)</label>
              <input
                id="pdfa-author"
                className="input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Organización o autor"
              />
            </div>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Aplanar formularios interactivos</b>
              <span>Fija los campos rellenados en el contenido estático de página.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={flattenForms}
                onChange={(e) => setFlattenForms(e.target.checked)}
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
            <FileArchive size={16} />
            {busy ? 'Empaquetando PDF/A…' : 'Convertir a PDF/A'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
