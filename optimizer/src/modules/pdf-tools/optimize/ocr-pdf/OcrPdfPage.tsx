import { useRef, useState } from 'react';
import { Download, ScanText } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { runLocalOcrPdf } from './service';
import { useApp } from '../../../../app/AppContext';
import { triggerBlobDownload } from '../../../../utils/download';

export function OcrPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [language, setLanguage] = useState('spa');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(PdfProcessResult & { extractedText?: string }) | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleRunOcr() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await runLocalOcrPdf(files[0], language, setProgress, cancelRef.current);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-ocr',
        toolLabel: 'OCR PDF (Tesseract)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('OCR local finalizado con éxito.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error durante el reconocimiento OCR.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="OPTIMIZAR PDF"
      title="OCR PDF"
      description="Reconoce texto en documentos escaneados localmente usando Tesseract.js en Web Workers."
      limitationNote="Tus documentos jamás se envían a ningún servidor. La primera vez que eliges un idioma, Tesseract.js descarga y guarda en caché del navegador el archivo de idioma (.traineddata); a partir de ahí funciona completamente sin conexión. La precisión depende de la nitidez del escaneo."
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
              <h2>Idioma de reconocimiento</h2>
              <p>Selecciona el idioma principal del documento escaneado.</p>
            </div>
          </div>

          <div className="field">
            <label htmlFor="ocr-lang">Idioma OCR</label>
            <select
              id="ocr-lang"
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={busy}
            >
              <option value="spa">Español (spa)</option>
              <option value="eng">Inglés (eng)</option>
              <option value="spa+eng">Español + Inglés (spa+eng)</option>
              <option value="por">Portugués (por)</option>
              <option value="fra">Francés (fra)</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleRunOcr}
          >
            <ScanText size={16} />
            {busy ? 'Ejecutando OCR local…' : 'Ejecutar OCR en navegador'}
          </button>

          {result?.extractedText && (
            <button
              type="button"
              className="btn btn-ghost btn-full"
              style={{ marginTop: 10 }}
              onClick={() =>
                triggerBlobDownload(
                  new Blob([result.extractedText ?? ''], { type: 'text/plain;charset=utf-8' }),
                  `${files[0]?.name.replace(/\.pdf$/i, '') || 'documento'}-ocr.txt`
                )
              }
            >
              <Download size={15} /> Descargar texto extraído (.txt)
            </button>
          )}
        </section>
      </div>
    </PdfToolShell>
  );
}
