import { useState } from 'react';
import { Download, X } from 'lucide-react';
import type { ProcessedImageResult } from '../types';
import { calcSavingsPercent, formatBytes, mimeToLabel } from '../utils/format';
import { triggerBlobDownload } from '../utils/download';

interface CompareModalProps {
  item: ProcessedImageResult | null;
  onClose: () => void;
}

export function CompareModal({ item, onClose }: CompareModalProps) {
  const [split, setSplit] = useState(50);

  if (!item) return null;

  const savings = calcSavingsPercent(item.originalSize, item.outputSize);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">COMPARACIÓN VISUAL ANTES / DESPUÉS</div>
            <h2>{item.outputName}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>

        <div className="compare-stage">
          <div className="compare-layer">
            <img src={item.outputUrl} alt="Optimizada" />
          </div>
          <div
            className="compare-layer"
            style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          >
            <img src={item.originalUrl} alt="Original" />
          </div>
          <div className="compare-divider" style={{ left: `${split}%` }} />
          <span className="compare-tag left">Original · {formatBytes(item.originalSize)}</span>
          <span className="compare-tag right">
            {mimeToLabel(item.format)} · {formatBytes(item.outputSize)}
          </span>
        </div>

        <div className="range-block" style={{ marginTop: 16 }}>
          <div className="range-block-head">
            <label htmlFor="compare-range">Desliza para comparar detalles</label>
            <strong>{split}% Original</strong>
          </div>
          <input
            id="compare-range"
            type="range"
            min={0}
            max={100}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
          />
        </div>

        <div className="stat-grid" style={{ marginBottom: 0 }}>
          <div className="stat-card">
            <span className="stat-card-head">Original</span>
            <strong className="stat-value" style={{ fontSize: 18 }}>
              {formatBytes(item.originalSize)}
            </strong>
            <span className="stat-sub">
              {item.originalWidth} × {item.originalHeight} px
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-card-head">Resultado</span>
            <strong className="stat-value emerald" style={{ fontSize: 18 }}>
              {formatBytes(item.outputSize)}
            </strong>
            <span className="stat-sub">
              {item.width} × {item.height} px
            </span>
          </div>
          <div className="stat-card">
            <span className="stat-card-head">Ahorro</span>
            <strong className="stat-value emerald" style={{ fontSize: 18 }}>
              {savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`}
            </strong>
            <span className="stat-sub">{mimeToLabel(item.format)}</span>
          </div>
          <div className="stat-card">
            <span className="stat-card-head">Tiempo</span>
            <strong className="stat-value" style={{ fontSize: 18 }}>
              {item.durationMs} ms
            </strong>
            <span className="stat-sub">En dispositivo</span>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cerrar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => triggerBlobDownload(item.outputBlob, item.outputName)}
          >
            <Download size={15} />
            Descargar imagen
          </button>
        </div>
      </div>
    </div>
  );
}
