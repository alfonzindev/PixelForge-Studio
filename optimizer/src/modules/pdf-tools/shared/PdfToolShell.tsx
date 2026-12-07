import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { PdfProcessProgress, PdfProcessResult } from './types';
import { calcSavingsPercent, formatBytes, mimeToLabel } from '../../../utils/format';
import { triggerBlobDownload } from '../../../utils/download';

interface PdfToolShellProps {
  categoryLabel: string;
  title: string;
  description: string;
  limitationNote?: string;
  busy?: boolean;
  progress?: PdfProcessProgress | null;
  onCancel?: () => void;
  error?: string | null;
  result?: PdfProcessResult | null;
  children: React.ReactNode;
}

export function PdfToolShell({
  categoryLabel,
  title,
  description,
  limitationNote,
  busy = false,
  progress = null,
  onCancel,
  error = null,
  result = null,
  children,
}: PdfToolShellProps) {
  const savings =
    result && result.originalSize > 0
      ? calcSavingsPercent(result.originalSize, result.blob.size)
      : 0;

  return (
    <div>
      <div style={{ marginBottom: 14 }}>
        <Link to="/app/pdf-tools" className="btn btn-ghost btn-sm">
          <ArrowLeft size={14} />
          Volver a PDF Tools
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div className="eyebrow">PDF TOOLS · {categoryLabel}</div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <span className="privacy-badge">
          <ShieldCheck size={15} />
          Procesamiento 100% en tu dispositivo
        </span>
      </div>

      {limitationNote && (
        <div className="pdf-limitation-box">
          <AlertTriangle size={16} />
          <div>
            <b>Nota técnica y alcance local:</b> {limitationNote}
          </div>
        </div>
      )}

      {error && (
        <div className="pdf-error-box" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {busy && progress && (
        <section className="panel" style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <b style={{ fontSize: 13 }}>{progress.label}</b>
              <span style={{ display: 'block', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                Ejecutándose localmente en tu navegador ({progress.percent}%)
              </span>
            </div>
            {onCancel && (
              <button type="button" className="btn btn-danger btn-sm" onClick={onCancel}>
                <XCircle size={14} /> Cancelar
              </button>
            )}
          </div>
          <div className="progress-bar-track" style={{ height: 8, marginTop: 10 }}>
            <div className="progress-bar-fill" style={{ width: `${Math.min(100, progress.percent)}%` }} />
          </div>
        </section>
      )}

      {children}

      {result && (
        <section className="panel pdf-result-card" style={{ marginTop: 20 }}>
          <div className="panel-heading" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="stat-icon emerald">
                <CheckCircle2 size={18} />
              </span>
              <div>
                <h2>Resultado listo para descargar</h2>
                <p>
                  {result.filename} · {mimeToLabel(result.format)} · {formatBytes(result.blob.size)}
                  {result.pageCount ? ` · ${result.pageCount} pág.` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => triggerBlobDownload(result.blob, result.filename)}
            >
              <ArrowDownToLine size={16} />
              Descargar {mimeToLabel(result.format)}
            </button>
          </div>

          {result.summary && (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
              {result.summary}
            </p>
          )}

          {result.originalSize > 0 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: result.warnings?.length ? 12 : 0 }}>
              <span className="pill">Entrada: {formatBytes(result.originalSize)}</span>
              <span className="pill sky">Salida: {formatBytes(result.blob.size)}</span>
              {savings > 0 && <span className="pill emerald">Ahorro: −{savings}%</span>}
            </div>
          )}

          {result.warnings && result.warnings.length > 0 && (
            <div className="pdf-limitation-box" style={{ marginBottom: 0, marginTop: 10 }}>
              <AlertTriangle size={15} />
              <div>
                {result.warnings.map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            </div>
          )}

          {result.previewText && (
            <pre className="pdf-text-preview">{result.previewText}</pre>
          )}
        </section>
      )}
    </div>
  );
}
