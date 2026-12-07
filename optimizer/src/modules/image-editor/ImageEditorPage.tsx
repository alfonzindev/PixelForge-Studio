import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  Sliders,
  Undo2,
  Upload,
} from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { useApp } from '../../app/AppContext';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat } from '../../types';
import { formatBytes } from '../../utils/format';
import { readImageDimensions } from '../../utils/fileCollector';
import { triggerBlobDownload } from '../../utils/download';

export function ImageEditorPage() {
  const { preferences, recordProcessRun, notify } = useApp();

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [naturalDims, setNaturalDims] = useState({ width: 0, height: 0 });

  // Transform controls
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Crop normalized % (0-100)
  const [cropEnabled, setCropEnabled] = useState(false);
  const [cropX, setCropX] = useState(10);
  const [cropY, setCropY] = useState(10);
  const [cropW, setCropW] = useState(80);
  const [cropH, setCropH] = useState(80);

  // Output resize
  const [outWidth, setOutWidth] = useState(0);
  const [outHeight, setOutHeight] = useState(0);

  // Image adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [blur, setBlur] = useState(0);

  const [format, setFormat] = useState<ImageMimeFormat>(preferences.defaultFormat);
  const [quality, setQuality] = useState(90);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'transform' | 'crop' | 'adjust'>('transform');

  async function handleLoadFile(files: File[]) {
    const file = files[0];
    if (!file) return;
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    const dims = await readImageDimensions(file);
    setSourceFile(file);
    setSourceUrl(URL.createObjectURL(file));
    setNaturalDims(dims);
    setOutWidth(dims.width);
    setOutHeight(dims.height);
    resetEdits(dims);
  }

  function resetEdits(dims = naturalDims) {
    setRotateDeg(0);
    setFlipH(false);
    setFlipV(false);
    setCropEnabled(false);
    setCropX(10);
    setCropY(10);
    setCropW(80);
    setCropH(80);
    setOutWidth(dims.width);
    setOutHeight(dims.height);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(0);
    setSepia(0);
    setBlur(0);
  }

  function applyCropAspect(ratioW: number, ratioH: number) {
    setCropEnabled(true);
    if (!naturalDims.width || !naturalDims.height) return;
    const imgRatio = naturalDims.width / naturalDims.height;
    const targetRatio = ratioW / ratioH;
    if (targetRatio > imgRatio) {
      const hPct = Math.round((imgRatio / targetRatio) * 100);
      setCropX(0);
      setCropW(100);
      setCropH(Math.max(10, Math.min(100, hPct)));
      setCropY(Math.round((100 - hPct) / 2));
    } else {
      const wPct = Math.round((targetRatio / imgRatio) * 100);
      setCropY(0);
      setCropH(100);
      setCropW(Math.max(10, Math.min(100, wPct)));
      setCropX(Math.round((100 - wPct) / 2));
    }
  }

  const previewFilter = useMemo(() => {
    return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blur}px)`;
  }, [brightness, contrast, saturation, grayscale, sepia, blur]);

  const previewTransform = useMemo(() => {
    return `rotate(${rotateDeg}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`;
  }, [rotateDeg, flipH, flipV]);

  async function handleExport() {
    if (!sourceFile || exporting) return;
    setExporting(true);
    try {
      const res = await processImageFile(sourceFile, {
        format,
        quality,
        exactWidth: outWidth > 0 ? outWidth : undefined,
        exactHeight: outHeight > 0 ? outHeight : undefined,
        keepAspectRatio: true,
        allowUpscale: true,
        rotateDeg,
        flipHorizontal: flipH,
        flipVertical: flipV,
        crop: cropEnabled
          ? {
              x: cropX / 100,
              y: cropY / 100,
              width: Math.min(1 - cropX / 100, cropW / 100),
              height: Math.min(1 - cropY / 100, cropH / 100),
            }
          : undefined,
        adjustments: { brightness, contrast, saturation, grayscale, sepia, blur },
        renameSuffix: '-editada',
      });

      if (res.status === 'done') {
        triggerBlobDownload(res.outputBlob, res.outputName);
        await recordProcessRun({
          tool: 'editor',
          toolLabel: 'Editor de imágenes',
          results: [res],
          quality,
        });
        notify(`Imagen editada descargada (${formatBytes(res.outputSize)}).`, 'success');
      } else {
        notify(res.error ?? 'No se pudo exportar la imagen editada.', 'error');
      }
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 05 · EDICIÓN VISUAL</div>
          <h1>Editor de imágenes</h1>
          <p>Recorta, rota, invierte, cambia dimensiones y ajusta color con vista previa en tiempo real.</p>
        </div>
        {sourceFile && (
          <div className="page-header-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => resetEdits()}>
              <Undo2 size={14} /> Restablecer ajustes
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (sourceUrl) URL.revokeObjectURL(sourceUrl);
                setSourceFile(null);
                setSourceUrl('');
              }}
            >
              <Upload size={14} /> Cambiar imagen
            </button>
          </div>
        )}
      </div>

      {!sourceFile ? (
        <section className="panel">
          <Dropzone
            multiple={false}
            allowFolders={false}
            onFilesAdded={handleLoadFile}
            title="Elige una imagen para abrirla en el editor"
            subtitle="Recorte, rotación, inversión, cambio de tamaño y ajustes básicos en tu navegador"
          />
        </section>
      ) : (
        <div className="editor-layout">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Vista previa interactiva</h2>
                <p>
                  {sourceFile.name} · {naturalDims.width} × {naturalDims.height} px ·{' '}
                  {formatBytes(sourceFile.size)}
                </p>
              </div>
              <div className="editor-toolbar" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setRotateDeg((d) => (d - 90 + 360) % 360)}
                  title="Rotar 90° izquierda"
                >
                  <RotateCcw size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setRotateDeg((d) => (d + 90) % 360)}
                  title="Rotar 90° derecha"
                >
                  <RotateCw size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${flipH ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setFlipH((v) => !v)}
                  title="Invertir horizontalmente"
                >
                  <FlipHorizontal2 size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${flipV ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setFlipV((v) => !v)}
                  title="Invertir verticalmente"
                >
                  <FlipVertical2 size={14} />
                </button>
              </div>
            </div>

            <div className="editor-canvas-stage">
              <div className="editor-preview-frame">
                <img
                  src={sourceUrl}
                  alt="Vista previa de edición"
                  style={{ filter: previewFilter, transform: previewTransform }}
                />
                {cropEnabled && (
                  <div
                    className="editor-crop-overlay"
                    style={{
                      left: `${cropX}%`,
                      top: `${cropY}%`,
                      width: `${Math.min(100 - cropX, cropW)}%`,
                      height: `${Math.min(100 - cropY, cropH)}%`,
                    }}
                  />
                )}
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="tab-bar">
              <button
                type="button"
                className={`tab-btn ${activeTab === 'transform' ? 'active' : ''}`}
                onClick={() => setActiveTab('transform')}
              >
                Tamaño
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'crop' ? 'active' : ''}`}
                onClick={() => setActiveTab('crop')}
              >
                <Crop size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Recorte
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === 'adjust' ? 'active' : ''}`}
                onClick={() => setActiveTab('adjust')}
              >
                <Sliders size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Ajustes
              </button>
            </div>

            {activeTab === 'transform' && (
              <div>
                <div className="field-row-2">
                  <div className="field">
                    <label htmlFor="ed-w">Ancho salida (px)</label>
                    <input
                      id="ed-w"
                      className="input"
                      type="number"
                      min={16}
                      max={10000}
                      value={outWidth}
                      onChange={(e) => setOutWidth(Math.max(16, Number(e.target.value)))}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="ed-h">Alto salida (px)</label>
                    <input
                      id="ed-h"
                      className="input"
                      type="number"
                      min={16}
                      max={10000}
                      value={outHeight}
                      onChange={(e) => setOutHeight(Math.max(16, Number(e.target.value)))}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Orientación actual</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="pill sky">Rotación: {rotateDeg}°</span>
                    <span className="pill">{flipH ? 'Flip H activo' : 'Flip H normal'}</span>
                    <span className="pill">{flipV ? 'Flip V activo' : 'Flip V normal'}</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'crop' && (
              <div>
                <div className="toggle-row">
                  <div className="toggle-row-text">
                    <b>Activar recorte</b>
                    <span>Define el área exacta que deseas conservar.</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={cropEnabled}
                      onChange={(e) => setCropEnabled(e.target.checked)}
                    />
                    <span className="switch-track" />
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => applyCropAspect(1, 1)}
                  >
                    1:1 Cuadrado
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => applyCropAspect(16, 9)}
                  >
                    16:9 Panorámico
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => applyCropAspect(4, 3)}
                  >
                    4:3 Clásico
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => applyCropAspect(9, 16)}
                  >
                    9:16 Vertical
                  </button>
                </div>

                {cropEnabled && (
                  <>
                    <div className="range-block">
                      <div className="range-block-head">
                        <span>Posición X</span>
                        <strong>{cropX}%</strong>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={cropX}
                        onChange={(e) => setCropX(Number(e.target.value))}
                      />
                    </div>
                    <div className="range-block">
                      <div className="range-block-head">
                        <span>Posición Y</span>
                        <strong>{cropY}%</strong>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={cropY}
                        onChange={(e) => setCropY(Number(e.target.value))}
                      />
                    </div>
                    <div className="range-block">
                      <div className="range-block-head">
                        <span>Ancho recorte</span>
                        <strong>{cropW}%</strong>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100 - cropX}
                        value={Math.min(cropW, 100 - cropX)}
                        onChange={(e) => setCropW(Number(e.target.value))}
                      />
                    </div>
                    <div className="range-block">
                      <div className="range-block-head">
                        <span>Alto recorte</span>
                        <strong>{cropH}%</strong>
                      </div>
                      <input
                        type="range"
                        min={15}
                        max={100 - cropY}
                        value={Math.min(cropH, 100 - cropY)}
                        onChange={(e) => setCropH(Number(e.target.value))}
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'adjust' && (
              <div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Brillo</span>
                    <strong>{brightness}%</strong>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={180}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                  />
                </div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Contraste</span>
                    <strong>{contrast}%</strong>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={180}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                  />
                </div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Saturación</span>
                    <strong>{saturation}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                  />
                </div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Escala de grises</span>
                    <strong>{grayscale}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={grayscale}
                    onChange={(e) => setGrayscale(Number(e.target.value))}
                  />
                </div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Sepia</span>
                    <strong>{sepia}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sepia}
                    onChange={(e) => setSepia(Number(e.target.value))}
                  />
                </div>
                <div className="range-block">
                  <div className="range-block-head">
                    <span>Desenfoque</span>
                    <strong>{blur} px</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={blur}
                    onChange={(e) => setBlur(Number(e.target.value))}
                  />
                </div>
              </div>
            )}

            <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '16px 0' }} />

            <div className="field-row-2">
              <div className="field">
                <label htmlFor="ed-format">Formato</label>
                <select
                  id="ed-format"
                  className="select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ImageMimeFormat)}
                >
                  <option value="image/webp">WebP</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="ed-qual">Calidad (%)</label>
                <input
                  id="ed-qual"
                  className="input"
                  type="number"
                  min={20}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(Math.min(100, Math.max(20, Number(e.target.value))))}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-full btn-large"
              disabled={exporting}
              onClick={handleExport}
            >
              <ArrowDownToLine size={16} />
              {exporting ? 'Exportando…' : 'Exportar y descargar'}
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
