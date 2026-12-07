import { useState } from 'react';
import { Crop } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageToCanvas } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { cropPdfPages } from './service';
import { useApp } from '../../../../app/AppContext';

export function CropPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState('');
  const [top, setTop] = useState(5);
  const [right, setRight] = useState(5);
  const [bottom, setBottom] = useState(5);
  const [left, setLeft] = useState(5);
  const [rangeExpr, setRangeExpr] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setPreviewUrl('');
    setError(null);
    setResult(null);
    if (!next[0]) return;
    try {
      const pdfDoc = await loadPdfJsDocument(next[0]);
      const canvas = await renderPdfPageToCanvas(pdfDoc, 1, 1.3);
      setPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
      await pdfDoc.destroy();
    } catch {
      setError('No se pudo renderizar la vista previa de la primera página.');
    }
  }

  async function handleCrop() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await cropPdfPages(
        files[0],
        { top, right, bottom, left, rangeExpr },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-crop',
        toolLabel: 'Recortar PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Márgenes recortados correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al recortar PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Recortar PDF"
      description="Recorta márgenes sobrantes visualmente aplicando CropBox y MediaBox sobre tus páginas."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <div className="split-workspace">
        <section className="panel">
          <PdfDropzone
            files={files}
            onFilesChange={handleFileSelect}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />

          {previewUrl && (
            <div className="pdf-canvas-stage" style={{ marginTop: 14 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Vista previa página 1 (el recuadro azul indica el área conservada)
              </span>
              <div className="pdf-interactive-frame" style={{ maxWidth: 380 }}>
                <img src={previewUrl} alt="Vista previa" />
                <div
                  className="editor-crop-overlay"
                  style={{
                    top: `${top}%`,
                    left: `${left}%`,
                    width: `${Math.max(10, 100 - left - right)}%`,
                    height: `${Math.max(10, 100 - top - bottom)}%`,
                  }}
                />
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="range-block">
            <div className="range-block-head">
              <span>Recorte superior</span>
              <strong>{top}%</strong>
            </div>
            <input type="range" min={0} max={40} value={top} onChange={(e) => setTop(Number(e.target.value))} />
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <span>Recorte inferior</span>
              <strong>{bottom}%</strong>
            </div>
            <input type="range" min={0} max={40} value={bottom} onChange={(e) => setBottom(Number(e.target.value))} />
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <span>Recorte izquierdo</span>
              <strong>{left}%</strong>
            </div>
            <input type="range" min={0} max={40} value={left} onChange={(e) => setLeft(Number(e.target.value))} />
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <span>Recorte derecho</span>
              <strong>{right}%</strong>
            </div>
            <input type="range" min={0} max={40} value={right} onChange={(e) => setRight(Number(e.target.value))} />
          </div>

          <div className="field">
            <label htmlFor="crop-range">Páginas a recortar (vacío = todas)</label>
            <input
              id="crop-range"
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
            onClick={handleCrop}
          >
            <Crop size={16} />
            {busy ? 'Recortando…' : 'Aplicar recorte'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
