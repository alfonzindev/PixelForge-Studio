import { useEffect, useState } from 'react';
import { Gauge, Star, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/Dropzone';
import { ResultsTable } from '../../components/ResultsTable';
import { useApp } from '../../app/AppContext';
import { useAvifSupport } from '../../hooks/useAvifSupport';
import { processImageFile } from '../../services/imageEngine';
import type { ImageMimeFormat, ProcessedImageResult, QueuedImageItem } from '../../types';
import { formatBytes } from '../../utils/format';

interface CompressionProfile {
  id: string;
  name: string;
  category: string;
  description: string;
  format: ImageMimeFormat;
  quality: number;
  maxWidth: number;
  maxHeight: number;
}

const PROFILES: CompressionProfile[] = [
  {
    id: 'ecommerce',
    name: 'Comercio electrónico',
    category: 'Catálogo',
    description: 'WebP 82% · Máx 1600px. Ideal para fichas de producto nítidas y ligeras.',
    format: 'image/webp',
    quality: 82,
    maxWidth: 1600,
    maxHeight: 1600,
  },
  {
    id: 'social',
    name: 'Redes sociales',
    category: 'Social',
    description: 'JPEG 85% · Máx 1440px. Evita recompresión agresiva de plataformas sociales.',
    format: 'image/jpeg',
    quality: 85,
    maxWidth: 1440,
    maxHeight: 1800,
  },
  {
    id: 'web-fast',
    name: 'Páginas web / Core Web Vitals',
    category: 'Rendimiento',
    description: 'WebP 74% · Máx 1920px. Máxima velocidad de carga LCP.',
    format: 'image/webp',
    quality: 74,
    maxWidth: 1920,
    maxHeight: 1200,
  },
  {
    id: 'ultra-light',
    name: 'Ultra ligero (Email / Docs)',
    category: 'Compacto',
    description: 'JPEG 62% · Máx 1024px. Peso mínimo para adjuntos y presentaciones.',
    format: 'image/jpeg',
    quality: 62,
    maxWidth: 1024,
    maxHeight: 1024,
  },
];

export function ImageCompressorPage() {
  const { recordProcessRun, addFavorite, pendingPreset, setPendingPreset, notify } = useApp();
  const avifSupported = useAvifSupport();

  const [queue, setQueue] = useState<QueuedImageItem[]>([]);
  const [results, setResults] = useState<ProcessedImageResult[]>([]);
  const [activeProfile, setActiveProfile] = useState<string>('ecommerce');
  const [format, setFormat] = useState<ImageMimeFormat>('image/webp');
  const [quality, setQuality] = useState(82);
  const [maxWidth, setMaxWidth] = useState(1600);
  const [maxHeight, setMaxHeight] = useState(1600);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pendingPreset && pendingPreset.tool === 'compressor') {
      if (pendingPreset.config.format) setFormat(pendingPreset.config.format);
      if (pendingPreset.config.quality) setQuality(pendingPreset.config.quality);
      if (pendingPreset.config.maxWidth) setMaxWidth(pendingPreset.config.maxWidth);
      if (pendingPreset.config.maxHeight) setMaxHeight(pendingPreset.config.maxHeight);
      setActiveProfile('custom');
      notify(`Perfil "${pendingPreset.title}" cargado.`, 'info');
      setPendingPreset(null);
    }
  }, [pendingPreset, setPendingPreset, notify]);

  function selectProfile(profile: CompressionProfile) {
    setActiveProfile(profile.id);
    setFormat(profile.format);
    setQuality(profile.quality);
    setMaxWidth(profile.maxWidth);
    setMaxHeight(profile.maxHeight);
  }

  function handleAdd(files: File[]) {
    const items: QueuedImageItem[] = files.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'queued',
      progress: 0,
    }));
    setQueue((prev) => [...prev, ...items]);
    setResults([]);
  }

  async function handleCompress() {
    if (queue.length === 0 || busy) return;
    setBusy(true);
    const out: ProcessedImageResult[] = [];

    for (const item of queue) {
      setQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'processing', progress: 50 } : q))
      );

      const res = await processImageFile(item.file, {
        format,
        quality,
        maxWidth,
        maxHeight,
        keepAspectRatio: true,
        allowUpscale: false,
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
      tool: 'compressor',
      toolLabel: 'Compresor avanzado',
      results: out,
      quality,
    });
    setBusy(false);
    notify('Compresión avanzada finalizada.', 'success');
  }

  async function saveProfileFavorite() {
    const profileName = PROFILES.find((p) => p.id === activeProfile)?.name ?? 'Personalizado';
    await addFavorite({
      kind: 'preset',
      title: `Compresor: ${profileName} (${quality}%)`,
      description: `Máx ${maxWidth}×${maxHeight}px, calidad ${quality}%.`,
      tool: 'compressor',
      config: { format, quality, maxWidth, maxHeight },
    });
    notify('Perfil de compresión guardado en Favoritos.', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HERRAMIENTA 04 · PERFILES DE COMPRESIÓN</div>
          <h1>Compresor avanzado</h1>
          <p>
            Aplica perfiles listos para comercio electrónico, redes sociales y páginas web, o
            calibra tu propia compresión.
          </p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={saveProfileFavorite}>
          <Star size={14} /> Guardar perfil
        </button>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Imágenes a comprimir</h2>
              <p>Procesa una o decenas de fotografías manteniendo nitidez visual.</p>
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

          <Dropzone onFilesAdded={handleAdd} title="Arrastra tus imágenes para compresión avanzada" />

          {queue.length > 0 && (
            <div className="queue-list">
              {queue.map((item) => (
                <div className="queue-item" key={item.id}>
                  <img src={item.previewUrl} alt="" className="queue-thumb" />
                  <div className="queue-meta">
                    <b>{item.file.name}</b>
                    <span>{formatBytes(item.file.size)}</span>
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
              <h2>Perfiles predefinidos</h2>
              <p>Selecciona un objetivo y ajusta los controles finos debajo.</p>
            </div>
          </div>

          <div className="preset-grid">
            {PROFILES.map((profile) => (
              <button
                type="button"
                key={profile.id}
                className={`preset-card ${activeProfile === profile.id ? 'selected' : ''}`}
                onClick={() => selectProfile(profile)}
              >
                <span className="pill sky" style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                  {profile.category}
                </span>
                <b>{profile.name}</b>
                <span>{profile.description}</span>
              </button>
            ))}
          </div>

          <div className="field">
            <label htmlFor="comp-format">Formato de salida</label>
            <select
              id="comp-format"
              className="select"
              value={format}
              onChange={(e) => {
                setActiveProfile('custom');
                setFormat(e.target.value as ImageMimeFormat);
              }}
            >
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/avif" disabled={!avifSupported}>
                AVIF {avifSupported ? '' : '(No disponible en este navegador)'}
              </option>
            </select>
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <label htmlFor="comp-quality">Calidad personalizada</label>
              <strong>{quality}%</strong>
            </div>
            <input
              id="comp-quality"
              type="range"
              min={15}
              max={100}
              value={quality}
              onChange={(e) => {
                setActiveProfile('custom');
                setQuality(Number(e.target.value));
              }}
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="comp-w">Ancho máx. (px)</label>
              <input
                id="comp-w"
                className="input"
                type="number"
                min={200}
                max={10000}
                value={maxWidth}
                onChange={(e) => {
                  setActiveProfile('custom');
                  setMaxWidth(Math.max(200, Number(e.target.value)));
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="comp-h">Alto máx. (px)</label>
              <input
                id="comp-h"
                className="input"
                type="number"
                min={200}
                max={10000}
                value={maxHeight}
                onChange={(e) => {
                  setActiveProfile('custom');
                  setMaxHeight(Math.max(200, Number(e.target.value)));
                }}
              />
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={queue.length === 0 || busy}
            onClick={handleCompress}
          >
            <Gauge size={16} />
            {busy ? 'Comprimiendo…' : `Comprimir ${queue.length || ''} imagen(es)`}
          </button>
        </section>
      </div>

      <ResultsTable results={results} zipFilename="pixelforge-comprimidas.zip" />
    </div>
  );
}
