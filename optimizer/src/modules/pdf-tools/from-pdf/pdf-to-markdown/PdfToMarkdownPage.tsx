import { useState } from 'react';
import { Copy, FileCode2 } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToMarkdown } from './service';
import { useApp } from '../../../../app/AppContext';

export function PdfToMarkdownPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [includePageHeaders, setIncludePageHeaders] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(PdfProcessResult & { markdown?: string }) | null>(null);

  async function handleConvert() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await convertPdfToMarkdown(files[0], includePageHeaders, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-markdown',
        toolLabel: 'PDF a Markdown (.md)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Markdown generado correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir PDF a Markdown.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a Markdown"
      description="Convierte el contenido textual y títulos de un PDF en un archivo Markdown (.md) listo para documentación."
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
          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Incluir separadores de página</b>
              <span>Agrega divisores horizontales entre páginas del documento original.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={includePageHeaders}
                onChange={(e) => setIncludePageHeaders(e.target.checked)}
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
            <FileCode2 size={16} />
            {busy ? 'Extrayendo Markdown…' : 'Convertir PDF a Markdown'}
          </button>

          {result?.markdown && (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              style={{ marginTop: 10 }}
              onClick={async () => {
                await navigator.clipboard.writeText(result.markdown ?? '');
                notify('Markdown copiado al portapapeles.', 'success');
              }}
            >
              <Copy size={15} /> Copiar Markdown al portapapeles
            </button>
          )}
        </section>
      </div>
    </PdfToolShell>
  );
}
