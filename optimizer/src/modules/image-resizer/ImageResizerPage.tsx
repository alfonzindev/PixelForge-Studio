import { useEffect, useState } from 'react';
import { Scaling, Star, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { ResultsTable } from '../../components/ResultsTable';
import { useApp } from '../../app/AppContext';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat, ProcessedImageResult, QueuedImageItem } from '../../types';
import { formatBytes } from '../../utils/format';
import { readImageDimensions } from '../../utils/fileCollector';

const SIZE_PRESETS = [
  { id: 'ecommerce', name: 'E-Commerce cuadrado', w: 1200, h: 1200, desc: '1200 × 1200 px' },
  { id: 'ig-post', name: 'Instagram Post', w: 1080, h: 1080, desc: '1080 × 1080 px (1:1)' },
  { id: 'ig-story', name: 'Story / Reel', w: 1080, h: 1920, desc: '1080 × 1920 px (9:16)' },
  { id: 'og', name: 'Open Graph / Blog', w: 1200, h: 630, desc: '1200 × 630 px' },
  { id: 'fhd', name: 'Full HD 1080p', w: 1920, h: 1080, desc: '1920 × 1080 px (16:9)' },
  { id: 'thumb', name: 'Miniatura Web', w: 640, h: 360, desc: '640 × 360 px' },
];

export function ImageResizerPage() {
  const { preferences, recordProcessRun, addFavorite, pendingPreset, setPendingPreset, notify } =
    useApp();

  const [queue, setQueue] = useState<QueuedImageItem[]>([]);
  const [results, setResults] = useState<ProcessedImageResult[]>([]);
  const [mode, setMode] = useState<'dimensions' | 'percent' | 'preset'>('dimensions');
  const [exactWidth, setExactWidth] = useState(1280);
  const [exactHeight, setExactHeight] = useState(720);
  const [scalePercent, setScalePercent] = useState(50);
  const [selectedPreset, setSelectedPreset] = useState('fhd');
  const [keepAspectRatio, setKeepAspectRatio] = useState(true);
  const [allowUpscale, setAllowUpscale] = useState(false);
  const [format, setFormat] = useState<ImageMimeFormat>(preferences.defaultFormat);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pendingPreset && pendingPreset.tool === 'resizer') {
      if (pendingPreset.config.exactWidth) setExactWidth(pendingPreset.config.exactWidth);
      if (pendingPreset.config.exactHeight) setExactHeight(pendingPreset.config.exactHeight);
      if (pendingPreset.config.scalePercent) {
        setMode('percent');
        setScalePercent(pendingPreset.config.scalePercent);
      }
      if (pendingPreset.config.keepAspectRatio !== undefined) {
        setKeepAspectRatio(pendingPreset.config.keepAspectRatio);
      }
      notify(`Preset "${pendingPreset.title}" cargado.`, 'info');
      setPendingPreset(null);
    }
  }, [pendingPreset, setPendingPreset, notify]);

  async function handleFiles(files: File[]) {
    const items: QueuedImageItem[] = await Promise.all(
      files.map(async (file) => {
        const dims = await readImageDimensions(file);
        return {
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          width: dims.width,
          height: dims.height,
          status: 'queued',
          progress: 0,
        };
      })
    );
    setQueue((prev) => [...prev, ...items]);
    setResults([]);
  }

  function applyPreset(presetId: string) {
    setSelectedPreset(presetId);
    const p = SIZE_PRESETS.find((x) => x.id === presetId);
    if (p) {
      setExactWidth(p.w);
      setExactHeight(p.h);
    }
  }

  async function handleResize() {
    if (queue.length === 0 || busy) return;
    setBusy(true);
    const out: ProcessedImageResult[] = [];

    for (const item of queue) {
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', progress: 50 } : q))
      );

      const res = await processImageFile(item.file, {
        format,
        quality: preferences.defaultQuality,
        exactWidth: mode === 'percent' ? undefined : exactWidth,
        exactHeight: mode === 'percent' ? undefined : exactHeight,
        scalePercent: mode === 'percent' ? scalePercent : undefined,
        keepAspectRatio,
        allowUpscale,
      });

      out.push(res);
      setResults([...out]);
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id ? { ...q, status: res.status === 'done' ? 'done' : 'error', progress: 100 } : q
        )
      );
    }

    await recordProcessRun({
      tool: 'resizer',
      toolLabel: 'Redimensionador',
      results: out,
      quality: preferences.defaultQuality,
    });
    setBusy(false);
    notify(`${out.filter((r) => r.status === 'done').length} imagen(es) redimensionadas.`, 'success');
  }

  async function handleSaveFavorite() {
    await addFavorite({
      kind: 'preset',
      title:
        mode === 'percent'
          ? `Escalar al ${scalePercent}%`
          : `Redimensionar ${exactWidth} × ${exactHeight} px`,
      description: keepAspectRatio ? 'Conservando proporciones originales.' : 'Tamaño exacto forzado.',
      tool: 'resizer',
      config:
        mode === 'percent'
          ? { scalePercent, keepAspectRatio }
          : { exactWidth, exactHeight, keepAspectRatio },
    });
    notify('Configuración de redimensionado guardada en Favoritos.', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 03 · DIMENSIONES</div>
          <h1>Redimensionador de imágenes</h1>
          <p>Ajusta medidas personalizadas, escala porcentual o medidas preestablecidas por lotes.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleSaveFavorite}>
          <Star size={14} /> Guardar configuración
        </button>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Archivos de entrada</h2>
              <p>Soporta selección múltiple y carpetas.</p>
            </div>
            {queue.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
                  setQueue([]);
                  setResults([]);
                }}
              >
                <Trash2 size={13} /> Vaciar
              </button>
            )}
          </div>

          <Dropzone onFilesAdded={handleFiles} title="Arrastra las imágenes a redimensionar" />

          {queue.length > 0 && (
            <div className="queue-list">
              {queue.map((item) => (
                <div className="queue-item" key={item.id}>
                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                  <div className="queue-meta">
                    <b>{item.file.name}</b>
                    <span>
                      {item.width ? `${item.width} × ${item.height} px · ` : ''}
                      {formatBytes(item.file.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => setQueue((prev) => prev.filter((q) => q.id !== item.id))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Modo de redimensionado</h2>
              <p>Elige medidas exactas, porcentaje o un tamaño preestablecido.</p>
            </div>
          </div>

          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${mode === 'dimensions' ? 'active' : ''}`}
              onClick={() => setMode('dimensions')}
            >
              Personalizado
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'percent' ? 'active' : ''}`}
              onClick={() => setMode('percent')}
            >
              Porcentaje (%)
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'preset' ? 'active' : ''}`}
              onClick={() => setMode('preset')}
            >
              Preestablecidos
            </button>
          </div>

          {mode === 'dimensions' && (
            <div className="field-row-2">
              <div className="field">
                <label htmlFor="res-w">Ancho (px)</label>
                <input
                  id="res-w"
                  className="input"
                  type="number"
                  min={16}
                  max={12000}
                  value={exactWidth}
                  onChange={(e) => setExactWidth(Math.max(16, Number(e.target.value)))}
                />
              </div>
              <div className="field">
                <label htmlFor="res-h">Alto (px)</label>
                <input
                  id="res-h"
                  className="input"
                  type="number"
                  min={16}
                  max={12000}
                  value={exactHeight}
                  onChange={(e) => setExactHeight(Math.max(16, Number(e.target.value)))}
                />
              </div>
            </div>
          )}

          {mode === 'percent' && (
            <div className="range-block">
              <div className="range-block-head">
                <label htmlFor="res-pct">Porcentaje de escala</label>
                <strong>{scalePercent}%</strong>
              </div>
              <input
                id="res-pct"
                type="range"
                min={10}
                max={200}
                step={5}
                value={scalePercent}
                onChange={(e) => setScalePercent(Number(e.target.value))}
              />
              <div className="range-hints">
                <span>10%</span>
                <span>50%</span>
                <span>100%</span>
                <span>200%</span>
              </div>
            </div>
          )}

          {mode === 'preset' && (
            <div className="preset-grid">
              {SIZE_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={`preset-card ${selectedPreset === p.id ? 'selected' : ''}`}
                  onClick={() => applyPreset(p.id)}
                >
                  <b>{p.name}</b>
                  <span>{p.desc}</span>
                </button>
              ))}
            </div>
          )}

          {mode !== 'percent' && (
            <>
              <div className="toggle-row">
                <div className="toggle-row-text">
                  <b>Conservar proporciones</b>
                  <span>Ajusta dentro de las dimensiones sin estirar la imagen.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={keepAspectRatio}
                    onChange={(e) => setKeepAspectRatio(e.target.checked)}
                  />
                  <span className="switch-track" />
                </label>
              </div>

              <div className="toggle-row">
                <div className="toggle-row-text">
                  <b>Permitir ampliación (upscale)</b>
                  <span>Agranda imágenes más pequeñas hasta la medida elegida.</span>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={allowUpscale}
                    onChange={(e) => setAllowUpscale(e.target.checked)}
                  />
                  <span className="switch-track" />
                </label>
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="res-format">Formato de salida</label>
            <select
              id="res-format"
              className="select"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageMimeFormat)}
            >
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={queue.length === 0 || busy}
            onClick={handleResize}
          >
            <Scaling size={16} />
            {busy ? 'Redimensionando…' : `Aplicar a ${queue.length || ''} imagen(es)`}
          </button>
        </section>
      </div>

      <ResultsTable results={results} zipFilename="pixelforge-redimensionadas.zip" />
    </div>
  );
}
