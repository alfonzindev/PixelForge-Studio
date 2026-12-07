import { useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  ShieldCheck,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { ResultsTable } from '../../components/ResultsTable';
import { useApp } from '../../app/AppContext';
import { useAvifSupport } from '../../hooks/useAvifSupport';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat, ProcessedImageResult, QueuedImageItem } from '../../types';
import { formatBytes, mimeToLabel } from '../../utils/format';
import { readImageDimensions } from '../../utils/fileCollector';

export function ImageOptimizerPage() {
  const { preferences, recordProcessRun, addFavorite, pendingPreset, setPendingPreset, notify } =
    useApp();
  const avifSupported = useAvifSupport();

  const [queue, setQueue] = useState<QueuedImageItem[]>([]);
  const [results, setResults] = useState<ProcessedImageResult[]>([]);
  const [format, setFormat] = useState<ImageMimeFormat>(preferences.defaultFormat);
  const [quality, setQuality] = useState<number>(preferences.defaultQuality);
  const [maxWidth, setMaxWidth] = useState<number>(preferences.defaultMaxWidth);
  const [maxHeight, setMaxHeight] = useState<number>(preferences.defaultMaxHeight);
  const [keepAspectRatio, setKeepAspectRatio] = useState<boolean>(preferences.keepAspectRatio);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pendingPreset && pendingPreset.tool === 'optimizer') {
      if (pendingPreset.config.format) setFormat(pendingPreset.config.format);
      if (pendingPreset.config.quality) setQuality(pendingPreset.config.quality);
      if (pendingPreset.config.maxWidth) setMaxWidth(pendingPreset.config.maxWidth);
      if (pendingPreset.config.maxHeight) setMaxHeight(pendingPreset.config.maxHeight);
      if (pendingPreset.config.keepAspectRatio !== undefined) {
        setKeepAspectRatio(pendingPreset.config.keepAspectRatio);
      }
      notify(`Configuración favorita "${pendingPreset.title}" aplicada.`, 'info');
      setPendingPreset(null);
    }
  }, [pendingPreset, setPendingPreset, notify]);

  async function handleFilesAdded(files: File[]) {
    const newItems: QueuedImageItem[] = await Promise.all(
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
    setQueue((prev) => [...prev, ...newItems]);
    setResults([]);
  }

  function removeItem(id: string) {
    setQueue((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  }

  function clearQueue() {
    queue.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setQueue([]);
    setResults([]);
  }

  async function handleOptimize() {
    if (queue.length === 0 || busy) return;
    setBusy(true);
    setResults([]);
    const collected: ProcessedImageResult[] = [];

    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      setQueue((prev) =>
        prev.map((q) => (q.id === current.id ? { ...q, status: 'processing', progress: 35 } : q))
      );

      const res = await processImageFile(current.file, {
        format,
        quality,
        maxWidth,
        maxHeight,
        keepAspectRatio,
        allowUpscale: false,
        renameSuffix: preferences.filenameSuffix,
      });

      collected.push(res);
      setResults([...collected]);
      setQueue((prev) =>
        prev.map((q) =>
          q.id === current.id
            ? {
                ...q,
                status: res.status === 'done' ? 'done' : 'error',
                progress: 100,
                error: res.error,
              }
            : q
        )
      );
    }

    await recordProcessRun({
      tool: 'optimizer',
      toolLabel: 'Optimizador de imágenes',
      results: collected,
      quality,
    });

    setBusy(false);
    const okCount = collected.filter((r) => r.status === 'done').length;
    notify(`${okCount} imagen(es) optimizadas y registradas en tu historial.`, 'success');
  }

  async function handleSaveFavorite() {
    await addFavorite({
      kind: 'preset',
      title: `Optimizador ${mimeToLabel(format)} ${quality}% (${maxWidth}×${maxHeight})`,
      description: `Formato ${mimeToLabel(format)}, calidad ${quality}%, límite ${maxWidth}×${maxHeight}px.`,
      tool: 'optimizer',
      config: { format, quality, maxWidth, maxHeight, keepAspectRatio },
    });
    notify('Configuración guardada en Favoritos.', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 01 · OPTIMIZACIÓN</div>
          <h1>Optimizador de imágenes</h1>
          <p>Reduce drásticamente el peso de tus archivos con procesamiento por lotes en tu dispositivo.</p>
        </div>
        <div className="page-header-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleSaveFavorite}>
            <Star size={14} />
            Guardar en favoritos
          </button>
          <span className="privacy-badge">
            <ShieldCheck size={15} />
            Procesamiento privado en navegador
          </span>
        </div>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Cola de archivos</h2>
              <p>Arrastra archivos sueltos o carpetas completas para procesarlos en serie.</p>
            </div>
            <span className="step-pill">01</span>
          </div>

          <Dropzone onFilesAdded={handleFilesAdded} />

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 16,
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <b>{queue.length} archivo(s) en cola</b>
            {queue.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearQueue}
                disabled={busy}
              >
                <Trash2 size={13} />
                Vaciar cola
              </button>
            )}
          </div>

          {queue.length > 0 && (
            <div className="queue-list">
              {queue.map((item) => (
                <div className="queue-item" key={item.id}>
                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                  <div className="queue-meta">
                    <b>{item.file.name}</b>
                    <span>
                      {formatBytes(item.file.size)}
                      {item.width ? ` · ${item.width} × ${item.height} px` : ''}
                    </span>
                    {(item.status === 'processing' || item.status === 'done') && (
                      <div className="progress-bar-track">
                        <div
                          className={`progress-bar-fill ${item.status === 'done' ? 'done' : ''}`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                  </div>
                  <span
                    className={`pill ${
                      item.status === 'done'
                        ? 'emerald'
                        : item.status === 'processing'
                          ? 'sky'
                          : item.status === 'error'
                            ? 'danger'
                            : ''
                    }`}
                  >
                    {item.status === 'done'
                      ? 'Listo'
                      : item.status === 'processing'
                        ? 'Procesando'
                        : item.status === 'error'
                          ? 'Error'
                          : 'En cola'}
                  </span>
                  <button
                    type="button"
                    className="icon-button danger"
                    disabled={busy}
                    onClick={() => removeItem(item.id)}
                    aria-label="Quitar de la cola"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Parámetros de salida</h2>
              <p>Equilibra nitidez visual, formato moderno y dimensiones máximas.</p>
            </div>
            <span className="step-pill">02</span>
          </div>

          <div className="field">
            <label htmlFor="opt-format">Formato de salida</label>
            <select
              id="opt-format"
              className="select"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageMimeFormat)}
            >
              <option value="image/webp">WebP — Recomendado para web</option>
              <option value="image/jpeg">JPEG — Compatibilidad universal</option>
              <option value="image/png">PNG — Conserva transparencia sin pérdida</option>
              <option value="image/avif" disabled={!avifSupported}>
                AVIF {avifSupported ? '— Compresión máxima' : '— No soportado por este navegador'}
              </option>
            </select>
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <label htmlFor="opt-quality">Calidad de compresión</label>
              <strong>{quality}%</strong>
            </div>
            <input
              id="opt-quality"
              type="range"
              min={20}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
            <div className="range-hints">
              <span>Menor peso (20%)</span>
              <span>Equilibrado (80%)</span>
              <span>Máxima (100%)</span>
            </div>
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="opt-maxw">Ancho máximo (px)</label>
              <input
                id="opt-maxw"
                className="input"
                type="number"
                min={100}
                max={12000}
                value={maxWidth}
                onChange={(e) => setMaxWidth(Math.max(100, Number(e.target.value)))}
              />
            </div>
            <div className="field">
              <label htmlFor="opt-maxh">Alto máximo (px)</label>
              <input
                id="opt-maxh"
                className="input"
                type="number"
                min={100}
                max={12000}
                value={maxHeight}
                onChange={(e) => setMaxHeight(Math.max(100, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Conservar proporciones originales</b>
              <span>Evita deformaciones ajustando dentro del cuadro máximo.</span>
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

          <div className="info-callout" style={{ marginBottom: 16 }}>
            <Zap size={16} />
            <span>
              Las imágenes más pequeñas que el límite definido no serán ampliadas. Se procesan con
              Web Workers para mantener la interfaz fluida.
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={queue.length === 0 || busy}
            onClick={handleOptimize}
          >
            <ArrowDownToLine size={17} />
            {busy ? 'Optimizando lote…' : `Optimizar ${queue.length || ''} imagen(es)`}
          </button>
        </section>
      </div>

      <ResultsTable results={results} zipFilename="pixelforge-optimizadas.zip" />
    </div>
  );
}
