import { useRef, useState } from 'react';
import { Layers, Play, Square, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { ResultsTable } from '../../components/ResultsTable';
import { useApp } from '../../app/AppContext';
import { useAvifSupport } from '../../hooks/useAvifSupport';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat, ProcessedImageResult, QueuedImageItem } from '../../types';
import { formatBytes } from '../../utils/format';

export function BatchProcessingPage() {
  const { preferences, recordProcessRun, notify } = useApp();
  const avifSupported = useAvifSupport();

  const [queue, setQueue] = useState<QueuedImageItem[]>([]);
  const [results, setResults] = useState<ProcessedImageResult[]>([]);
  const [format, setFormat] = useState<ImageMimeFormat>(preferences.defaultFormat);
  const [quality, setQuality] = useState(preferences.defaultQuality);
  const [resizeEnabled, setResizeEnabled] = useState(true);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [maxHeight, setMaxHeight] = useState(1920);
  const [renamePrefix, setRenamePrefix] = useState('');
  const [renameSuffix, setRenameSuffix] = useState('-opt');
  const [addSequence, setAddSequence] = useState(true);
  const [busy, setBusy] = useState(false);
  const [overallProgress, setOverallProgress] = useState(0);
  const cancelRef = useRef(false);

  function handleAdd(files: File[]) {
    const mapped: QueuedImageItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
      progress: 0,
    }));
    setQueue((prev) => [...prev, ...mapped]);
    setResults([]);
  }

  async function runBatch() {
    if (queue.length === 0 || busy) return;
    cancelRef.current = false;
    setBusy(true);
    setOverallProgress(0);
    setResults([]);

    const out: ProcessedImageResult[] = [];

    for (let i = 0; i < queue.length; i++) {
      if (cancelRef.current) break;
      const item = queue[i];
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', progress: 40 } : q))
      );

      const res = await processImageFile(item.file, {
        format,
        quality,
        maxWidth: resizeEnabled ? maxWidth : undefined,
        maxHeight: resizeEnabled ? maxHeight : undefined,
        keepAspectRatio: true,
        allowUpscale: false,
        renamePrefix,
        renameSuffix,
        sequenceNumber: addSequence ? i + 1 : undefined,
      });

      out.push(res);
      setResults([...out]);
      setOverallProgress(Math.round(((i + 1) / queue.length) * 100));
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: res.status === 'done' ? 'done' : 'error', progress: 100 }
            : q
        )
      );
    }

    if (out.length > 0) {
      await recordProcessRun({
        tool: 'batch',
        toolLabel: 'Procesamiento por lotes',
        results: out,
        quality,
      });
    }

    setBusy(false);
    notify(
      cancelRef.current
        ? `Lote detenido. Se completaron ${out.length} archivos.`
        : `Lote completado: ${out.filter((r) => r.status === 'done').length} imágenes listas.`,
      cancelRef.current ? 'warning' : 'success'
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 06 · AUTOMATIZACIÓN MASIVA</div>
          <h1>Procesamiento por lotes</h1>
          <p>
            Combina redimensionado, conversión de formato, compresión y renombrado secuencial sobre
            carpetas completas sin bloquear tu navegador.
          </p>
        </div>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Cola de lote ({queue.length})</h2>
              <p>Arrastra carpetas completas o múltiples imágenes.</p>
            </div>
            {queue.length > 0 && !busy && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
                  setQueue([]);
                  setResults([]);
                }}
              >
                <Trash2 size={13} /> Vaciar lote
              </button>
            )}
          </div>

          <Dropzone
            onFilesAdded={handleAdd}
            title="Arrastra carpetas o lotes de imágenes aquí"
            subtitle="Procesamiento secuencial en Web Worker con progreso individual"
          />

          {busy && (
            <div style={{ marginTop: 14 }}>
              <div className="range-block-head">
                <span>Progreso total del lote</span>
                <strong>{overallProgress}%</strong>
              </div>
              <div className="progress-bar-track" style={{ height: 8 }}>
                <div className="progress-bar-fill" style={{ width: `${overallProgress}%` }} />
              </div>
            </div>
          )}

          {queue.length > 0 && (
            <div className="queue-list">
              {queue.map((item, idx) => (
                <div className="queue-item" key={item.id}>
                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                  <div className="queue-meta">
                    <b>
                      #{idx + 1} · {item.file.name}
                    </b>
                    <span>{formatBytes(item.file.size)}</span>
                    <div className="progress-bar-track">
                      <div
                        className={`progress-bar-fill ${item.status === 'done' ? 'done' : ''}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                  <span
                    className={`pill ${
                      item.status === 'done'
                        ? 'emerald'
                        : item.status === 'processing'
                          ? 'sky'
                          : ''
                    }`}
                  >
                    {item.status === 'done'
                      ? 'Listo'
                      : item.status === 'processing'
                        ? 'En curso'
                        : 'Pendiente'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Reglas del flujo por lotes</h2>
              <p>Se aplicarán en orden a cada imagen de la cola.</p>
            </div>
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="batch-fmt">Formato destino</label>
              <select
                id="batch-fmt"
                className="select"
                value={format}
                onChange={(e) => setFormat(e.target.value as ImageMimeFormat)}
              >
                <option value="image/webp">WebP</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG</option>
                <option value="image/avif" disabled={!avifSupported}>
                  AVIF {avifSupported ? '' : '(No soportado)'}
                </option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="batch-q">Calidad (%)</label>
              <input
                id="batch-q"
                className="input"
                type="number"
                min={20}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Math.min(100, Math.max(20, Number(e.target.value))))}
              />
            </div>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Limitar dimensiones máximas</b>
              <span>Reduce imágenes más grandes conservando su relación de aspecto.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={resizeEnabled}
                onChange={(e) => setResizeEnabled(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          {resizeEnabled && (
            <div className="field-row-2">
              <div className="field">
                <label htmlFor="batch-w">Ancho máx. (px)</label>
                <input
                  id="batch-w"
                  className="input"
                  type="number"
                  min={100}
                  max={10000}
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Math.max(100, Number(e.target.value)))}
                />
              </div>
              <div className="field">
                <label htmlFor="batch-h">Alto máx. (px)</label>
                <input
                  id="batch-h"
                  className="input"
                  type="number"
                  min={100}
                  max={10000}
                  value={maxHeight}
                  onChange={(e) => setMaxHeight(Math.max(100, Number(e.target.value)))}
                />
              </div>
            </div>
          )}

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="batch-pre">Prefijo de archivo</label>
              <input
                id="batch-pre"
                className="input"
                value={renamePrefix}
                onChange={(e) => setRenamePrefix(e.target.value)}
                placeholder="Ej. tienda-"
              />
            </div>
            <div className="field">
              <label htmlFor="batch-suf">Sufijo de archivo</label>
              <input
                id="batch-suf"
                className="input"
                value={renameSuffix}
                onChange={(e) => setRenameSuffix(e.target.value)}
                placeholder="Ej. -opt"
              />
            </div>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Numeración secuencial (-001, -002…)</b>
              <span>Evita colisiones de nombres al exportar catálogos completos.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={addSequence}
                onChange={(e) => setAddSequence(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-full btn-large"
              disabled={queue.length === 0 || busy}
              onClick={runBatch}
            >
              <Play size={16} />
              {busy ? 'Procesando lote…' : `Ejecutar lote (${queue.length})`}
            </button>
            {busy && (
              <button
                type="button"
                className="btn btn-danger btn-large"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                <Square size={15} /> Detener
              </button>
            )}
          </div>
        </section>
      </div>

      <ResultsTable results={results} zipFilename="pixelforge-lote.zip" />
    </div>
  );
}
