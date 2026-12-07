import { useState } from 'react';
import { ArrowDownToLine, CheckCircle2, Eye, FileImage, PackageCheck, XCircle } from 'lucide-react';
import type { ProcessedImageResult } from '../types';
import { calcSavingsPercent, formatBytes, mimeToLabel } from '../utils/format';
import { downloadFilesAsZip, triggerBlobDownload } from '../utils/download';
import { CompareModal } from './CompareModal';

interface ResultsTableProps {
  results: ProcessedImageResult[];
  zipFilename?: string;
}

export function ResultsTable({ results, zipFilename = 'pixelforge-resultados.zip' }: ResultsTableProps) {
  const [inspecting, setInspecting] = useState<ProcessedImageResult | null>(null);

  if (results.length === 0) return null;

  const doneItems = results.filter((r) => r.status === 'done');
  const totalIn = doneItems.reduce((acc, r) => acc + r.originalSize, 0);
  const totalOut = doneItems.reduce((acc, r) => acc + r.outputSize, 0);
  const totalSavings = calcSavingsPercent(totalIn, totalOut);

  async function handleZip() {
    if (doneItems.length === 0) return;
    await downloadFilesAsZip(
      doneItems.map((item) => ({ name: item.outputName, blob: item.outputBlob })),
      zipFilename
    );
  }

  return (
    <section className="panel" style={{ marginTop: 20 }}>
      <div className="panel-heading">
        <div>
          <div className="eyebrow">PROCESAMIENTO COMPLETADO</div>
          <h2 style={{ marginTop: 4 }}>Resultados listos para descargar</h2>
          <p>Tus archivos originales no han sido modificados ni subidos a ningún servidor.</p>
        </div>
        {doneItems.length > 0 && (
          <button type="button" className="btn btn-primary" onClick={handleZip}>
            <PackageCheck size={16} />
            Descargar todo en ZIP ({doneItems.length})
          </button>
        )}
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-card-head">Procesadas</span>
          <strong className="stat-value">{doneItems.length}</strong>
          <span className="stat-sub">de {results.length} archivos</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-head">Peso original</span>
          <strong className="stat-value">{formatBytes(totalIn)}</strong>
          <span className="stat-sub">Acumulado de entrada</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-head">Peso final</span>
          <strong className="stat-value emerald">{formatBytes(totalOut)}</strong>
          <span className="stat-sub">Acumulado optimizado</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-head">Ahorro total</span>
          <strong className="stat-value emerald">
            {totalSavings >= 0 ? `-${totalSavings}%` : `+${Math.abs(totalSavings)}%`}
          </strong>
          <span className="stat-sub">
            {totalIn > totalOut ? `${formatBytes(totalIn - totalOut)} ahorrados` : 'Sin reducción'}
          </span>
        </div>
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Archivo</th>
              <th>Dimensiones</th>
              <th>Formato</th>
              <th>Original</th>
              <th>Resultado</th>
              <th>Ahorro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => {
              const savings = calcSavingsPercent(item.originalSize, item.outputSize);
              return (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.status === 'done' ? (
                        <img src={item.outputUrl} alt="" className="queue-thumb" />
                      ) : (
                        <span className="queue-thumb" style={{ display: 'grid', placeItems: 'center' }}>
                          <FileImage size={16} />
                        </span>
                      )}
                      <div>
                        <b style={{ display: 'block', color: 'var(--text-primary)', fontSize: 13 }}>
                          {item.outputName}
                        </b>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {item.status === 'error' ? item.error : `${item.durationMs} ms`}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td>
                    {item.status === 'done' ? `${item.width} × ${item.height}` : '—'}
                  </td>
                  <td>
                    <span className="pill sky">{mimeToLabel(item.format)}</span>
                  </td>
                  <td>{formatBytes(item.originalSize)}</td>
                  <td style={{ fontWeight: 700, color: 'var(--accent-emerald)' }}>
                    {item.status === 'done' ? formatBytes(item.outputSize) : 'Error'}
                  </td>
                  <td>
                    {item.status === 'done' ? (
                      <span className={`pill ${savings >= 0 ? 'emerald' : 'amber'}`}>
                        <CheckCircle2 size={12} />
                        {savings >= 0 ? `-${savings}%` : `+${Math.abs(savings)}%`}
                      </span>
                    ) : (
                      <span className="pill danger">
                        <XCircle size={12} /> Error
                      </span>
                    )}
                  </td>
                  <td>
                    {item.status === 'done' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setInspecting(item)}
                          title="Comparar antes y después"
                        >
                          <Eye size={14} />
                          Comparar
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => triggerBlobDownload(item.outputBlob, item.outputName)}
                          title="Descargar archivo"
                        >
                          <ArrowDownToLine size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <CompareModal item={inspecting} onClose={() => setInspecting(null)} />
    </section>
  );
}
