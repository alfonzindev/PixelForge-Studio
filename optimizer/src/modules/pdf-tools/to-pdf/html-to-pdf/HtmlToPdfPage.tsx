import { useState } from 'react';
import { Code2 } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertHtmlToPdf } from './service';
import { useApp } from '../../../../app/AppContext';

const SAMPLE_HTML = `<h1>Informe Trimestral</h1>
<p>Este documento HTML se convierte localmente a PDF dentro de tu navegador sin enviar datos a servidores.</p>
<h2>Puntos clave</h2>
<ul>
  <li>Procesamiento privado en el dispositivo.</li>
  <li>Texto seleccionable y tablas limpias.</li>
</ul>
<table>
  <tr><th>Indicador</th><th>Valor</th></tr>
  <tr><td>Ahorro promedio</td><td>84%</td></tr>
  <tr><td>Subidas a la nube</td><td>0 bytes</td></tr>
</table>`;

export function HtmlToPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [mode, setMode] = useState<'file' | 'code'>('file');
  const [files, setFiles] = useState<File[]>([]);
  const [htmlCode, setHtmlCode] = useState(SAMPLE_HTML);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter'>('A4');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleConvert() {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      let source = htmlCode;
      let name = 'documento-html.html';
      let size = new Blob([htmlCode]).size;

      if (mode === 'file') {
        if (!files[0]) throw new Error('Selecciona un archivo .html o .htm.');
        source = await files[0].text();
        name = files[0].name;
        size = files[0].size;
      }

      const res = await convertHtmlToPdf(source, name, size, pageSize, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-html-to-pdf',
        toolLabel: 'HTML a PDF',
        originalNames: [name],
        totalOriginalSize: size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('HTML convertido a PDF.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir HTML.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR A PDF"
      title="HTML a PDF"
      description="Transforma archivos .html/.htm o código HTML en un PDF limpio sin ejecutar scripts externos."
      limitationNote="Por seguridad y privacidad offline, no se descargan hojas CSS externas ni se ejecutan scripts; se maqueta la estructura semántica HTML (h1-h4, párrafos, listas y tablas)."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <div className="split-workspace">
        <section className="panel">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${mode === 'file' ? 'active' : ''}`}
              onClick={() => setMode('file')}
            >
              Archivo .html
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'code' ? 'active' : ''}`}
              onClick={() => setMode('code')}
            >
              Pegar código HTML
            </button>
          </div>

          {mode === 'file' ? (
            <PdfDropzone
              files={files}
              onFilesChange={(n) => {
                setFiles(n);
                setError(null);
                setResult(null);
              }}
              accept=".html,.htm,text/html"
              acceptLabel="HTML (.html, .htm)"
              allowedExtensions={['.html', '.htm']}
              disabled={busy}
              onValidationError={setError}
            />
          ) : (
            <div className="field">
              <label htmlFor="html-src">Código HTML</label>
              <textarea
                id="html-src"
                className="textarea"
                style={{ minHeight: 220, fontFamily: 'monospace', fontSize: 12 }}
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
              />
            </div>
          )}
        </section>

        <section className="panel">
          <div className="field">
            <label htmlFor="h2p-size">Tamaño de página</label>
            <select
              id="h2p-size"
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
            disabled={busy || (mode === 'file' && files.length === 0) || (mode === 'code' && !htmlCode.trim())}
            onClick={handleConvert}
          >
            <Code2 size={16} />
            {busy ? 'Generando PDF…' : 'Convertir HTML a PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
