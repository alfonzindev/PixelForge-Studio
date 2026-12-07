import { useRef, useState } from 'react';
import { Download, FileImage } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToJpg, type RenderedPageJpg } from './service';
import { useApp } from '../../../../app/AppContext';
import { triggerBlobDownload } from '../../../../utils/download';

export function PdfToJpgPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(88);
  const [rangeExpr, setRangeExpr] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(PdfProcessResult & { pages: RenderedPageJpg[] }) | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleConvert() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await convertPdfToJpg(
        files[0],
        { scale, quality, rangeExpr },
        setProgress,
        cancelRef.current
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-jpg',
        toolLabel: 'PDF a JPG',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify(`${res.pages.length} página(s) convertidas a JPG.`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir PDF a JPG.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a JPG"
      description="Convierte cada página de tu PDF en una imagen JPG nítida con control de resolución y calidad."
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
          <div className="field">
            <label htmlFor="p2j-scale">Resolución de renderizado</label>
            <select
              id="p2j-scale"
              className="select"
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
            >
              <option value={1.5}>Estándar (108 DPI · ligero)</option>
              <option value={2}>Alta nitidez (144 DPI · recomendado)</option>
              <option value={3}>Muy alta (216 DPI · impresión)</option>
            </select>
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <label htmlFor="p2j-qual">Calidad JPG</label>
              <strong>{quality}%</strong>
            </div>
            <input
              id="p2j-qual"
              type="range"
              min={45}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="p2j-range">Rango de páginas (opcional, vacío = todas)</label>
            <input
              id="p2j-range"
              className="input"
              value={rangeExpr}
              onChange={(e) => setRangeExpr(e.target.value)}
              placeholder="Ej. 1-3, 5"
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileImage size={16} />
            {busy ? 'Renderizando páginas…' : 'Convertir PDF a JPG'}
          </button>
        </section>
      </div>

      {result && result.pages.length > 0 && (
        <section className="panel" style={{ marginTop: 18 }}>
          <div className="panel-heading">
            <div>
              <h2>Vista previa de páginas ({result.pages.length})</h2>
              <p>Puedes descargar cualquier página de forma individual o el ZIP completo arriba.</p>
            </div>
          </div>
          <div className="pdf-thumb-grid">
            {result.pages.map((p) => (
              <div className="pdf-thumb-card" key={p.pageNumber} style={{ cursor: 'default' }}>
                <div className="pdf-thumb-img-wrap">
                  <img src={p.url} alt={`Página ${p.pageNumber}`} />
                </div>
                <div className="pdf-thumb-footer">
                  <span>Pág. {p.pageNumber}</span>
                  <button
                    type="button"
                    className="icon-button"
                    style={{ padding: 4 }}
                    onClick={() => triggerBlobDownload(p.blob, p.filename)}
                    title="Descargar esta página"
                  >
                    <Download size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </PdfToolShell>
  );
}
