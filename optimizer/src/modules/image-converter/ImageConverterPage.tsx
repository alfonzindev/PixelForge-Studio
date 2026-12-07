import { useState } from 'react';
import { CheckCircle2, Info, RefreshCw, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { ResultsTable } from '../../components/ResultsTable';
import { useApp } from '../../app/AppContext';
import { useAvifSupport } from '../../hooks/useAvifSupport';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat, ProcessedImageResult, QueuedImageItem } from '../../types';
import { formatBytes } from '../../utils/format';

const FORMAT_CARDS: Array<{
  mime: ImageMimeFormat;
  label: string;
  ext: string;
  summary: string;
}> = [
  {
    mime: 'image/webp',
    label: 'WebP',
    ext: '.webp',
    summary: 'Ideal para web moderna con excelente compresión y soporte de transparencia.',
  },
  {
    mime: 'image/jpeg',
    label: 'JPG / JPEG',
    ext: '.jpg',
    summary: 'Estándar universal para fotografías, tiendas online y correo electrónico.',
  },
  {
    mime: 'image/png',
    label: 'PNG',
    ext: '.png',
    summary: 'Sin pérdida con canal alfa para gráficos, iconos y capturas de interfaz.',
  },
  {
    mime: 'image/avif',
    label: 'AVIF',
    ext: '.avif',
    summary: 'Máxima eficiencia moderna (requiere soporte de codificación del navegador).',
  },
];

export function ImageConverterPage() {
  const { recordProcessRun, notify } = useApp();
  const avifSupported = useAvifSupport();
  const [queue, setQueue] = useState<QueuedImageItem[]>([]);
  const [results, setResults] = useState<ProcessedImageResult[]>([]);
  const [targetFormat, setTargetFormat] = useState<ImageMimeFormat>('image/webp');
  const [quality, setQuality] = useState(88);
  const [busy, setBusy] = useState(false);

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

  async function handleConvert() {
    if (queue.length === 0 || busy) return;
    setBusy(true);
    const out: ProcessedImageResult[] = [];

    for (const item of queue) {
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', progress: 45 } : q))
      );

      const res = await processImageFile(item.file, {
        format: targetFormat,
        quality,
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
      tool: 'converter',
      toolLabel: 'Conversor de imágenes',
      results: out,
      quality,
    });
    setBusy(false);
    notify(`Conversión completada (${out.filter((r) => r.status === 'done').length} archivos).`, 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 02 · FORMATOS</div>
          <h1>Conversor de imágenes</h1>
          <p>Convierte entre JPG, JPEG, PNG, WebP y AVIF manteniendo las dimensiones originales.</p>
        </div>
        <span className={`pill ${avifSupported ? 'emerald' : 'amber'}`}>
          <CheckCircle2 size={13} />
          AVIF {avifSupported ? 'soportado en este navegador' : 'no disponible en este navegador'}
        </span>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Imágenes a convertir</h2>
              <p>Acepta JPG, JPEG, PNG, WebP y AVIF para conversión por lotes.</p>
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
                <Trash2 size={13} /> Limpiar
              </button>
            )}
          </div>

          <Dropzone onFilesAdded={handleAdd} title="Arrastra las imágenes que deseas convertir" />

          {queue.length > 0 && (
            <div className="queue-list">
              {queue.map((item) => (
                <div className="queue-item" key={item.id}>
                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                  <div className="queue-meta">
                    <b>{item.file.name}</b>
                    <span>
                      {item.file.type || 'Imagen'} · {formatBytes(item.file.size)}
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
              <h2>Formato de destino</h2>
              <p>Selecciona el formato objetivo para todo el lote.</p>
            </div>
          </div>

          <div className="preset-grid">
            {FORMAT_CARDS.map((card) => {
              const disabled = card.mime === 'image/avif' && !avifSupported;
              return (
                <button
                  type="button"
                  key={card.mime}
                  disabled={disabled}
                  className={`preset-card ${targetFormat === card.mime ? 'selected' : ''}`}
                  onClick={() => setTargetFormat(card.mime)}
                >
                  <b>
                    {card.label} ({card.ext})
                  </b>
                  <span>{disabled ? 'Tu navegador actual no codifica AVIF.' : card.summary}</span>
                </button>
              );
            })}
          </div>

          {targetFormat !== 'image/png' && (
            <div className="range-block">
              <div className="range-block-head">
                <label htmlFor="conv-quality">Calidad de codificación</label>
                <strong>{quality}%</strong>
              </div>
              <input
                id="conv-quality"
                type="range"
                min={30}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
            </div>
          )}

          <div className="info-callout" style={{ marginBottom: 16 }}>
            <Info size={16} />
            <span>
              Al convertir PNG transparente a JPEG, el fondo transparente se rellena automáticamente
              en blanco puro para evitar artefactos oscuros.
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={queue.length === 0 || busy}
            onClick={handleConvert}
          >
            <RefreshCw size={16} />
            {busy ? 'Convirtiendo…' : `Convertir ${queue.length || ''} archivo(s)`}
          </button>
        </section>
      </div>

      <ResultsTable results={results} zipFilename="pixelforge-convertidas.zip" />
    </div>
  );
}
