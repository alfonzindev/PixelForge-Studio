import { useState } from 'react';
import { Droplets } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { applyPdfWatermark } from './service';
import { useApp } from '../../../../app/AppContext';

export function WatermarkPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState<'text' | 'image'>('text');
  const [text, setText] = useState('CONFIDENCIAL · PIXELFORGE');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [opacity, setOpacity] = useState(22);
  const [angleDeg, setAngleDeg] = useState(35);
  const [fontSize, setFontSize] = useState(36);
  const [imageScale, setImageScale] = useState(40);
  const [tiled, setTiled] = useState(false);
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
      const res = await applyPdfWatermark(
        files[0],
        {
          kind,
          text,
          imageFile,
          opacity: opacity / 100,
          angleDeg,
          fontSize,
          imageScale: imageScale / 100,
          tiled,
        },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-watermark',
        toolLabel: 'Marcas de agua PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Marca de agua aplicada correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al añadir marca de agua.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Marcas de agua"
      description="Estampa marcas de agua de texto o logotipo PNG/JPG con ángulo, opacidad y repetición en mosaico."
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
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${kind === 'text' ? 'active' : ''}`}
              onClick={() => setKind('text')}
            >
              Texto
            </button>
            <button
              type="button"
              className={`tab-btn ${kind === 'image' ? 'active' : ''}`}
              onClick={() => setKind('image')}
            >
              Imagen / Logo
            </button>
          </div>

          {kind === 'text' ? (
            <>
              <div className="field">
                <label htmlFor="wm-text">Texto de la marca de agua</label>
                <input
                  id="wm-text"
                  className="input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>

              <div className="range-block">
                <div className="range-block-head">
                  <span>Tamaño de texto</span>
                  <strong>{fontSize} pt</strong>
                </div>
                <input
                  type="range"
                  min={14}
                  max={72}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
              </div>

              <div className="toggle-row">
                <div className="toggle-row-text">
                  <b>Patrón en mosaico</b>
                  <span>Repite la marca de agua a lo largo de toda la página.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={tiled}
                    onChange={(e) => setTiled(e.target.checked)}
                  />
                  <span className="switch-track" />
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label htmlFor="wm-img">Logotipo (PNG o JPG)</label>
                <input
                  id="wm-img"
                  className="input"
                  style={{ paddingTop: 7 }}
                  type="file"
                  accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </div>
              <div className="range-block">
                <div className="range-block-head">
                  <span>Ancho relativo en página</span>
                  <strong>{imageScale}%</strong>
                </div>
                <input
                  type="range"
                  min={10}
                  max={85}
                  value={imageScale}
                  onChange={(e) => setImageScale(Number(e.target.value))}
                />
              </div>
            </>
          )}

          <div className="range-block">
            <div className="range-block-head">
              <span>Opacidad</span>
              <strong>{opacity}%</strong>
            </div>
            <input
              type="range"
              min={5}
              max={90}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
            />
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <span>Ángulo de rotación</span>
              <strong>{angleDeg}°</strong>
            </div>
            <input
              type="range"
              min={-90}
              max={90}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy || (kind === 'image' && !imageFile)}
            onClick={handleRun}
          >
            <Droplets size={16} />
            {busy ? 'Estampando…' : 'Aplicar marca de agua'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
