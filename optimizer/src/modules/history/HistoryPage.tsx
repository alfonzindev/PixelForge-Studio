import { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronRight,
  History,
  PackageCheck,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { getCachedBlob, getCachedBlobsForHistory } from '../../services/indexedDb';
import { formatBytes, formatDateTime, mimeToLabel } from '../../utils/format';
import { downloadFilesAsZip, triggerBlobDownload } from '../../utils/download';

export function HistoryPage() {
  const { history, removeHistoryItem, clearHistory, notify } = useApp();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'image' | 'pdf'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((rec) => {
      const cat = rec.category ?? (rec.tool.startsWith('pdf-') ? 'pdf' : 'image');
      if (categoryFilter !== 'all' && cat !== categoryFilter) return false;
      if (!q) return true;
      return (
        rec.toolLabel.toLowerCase().includes(q) ||
        rec.files.some(
          (f) =>
            f.outputName.toLowerCase().includes(q) || f.originalName.toLowerCase().includes(q)
        )
      );
    });
  }, [history, query, categoryFilter]);

  async function handleRedownloadFile(fileId: string, fallbackName: string) {
    const cached = await getCachedBlob(fileId);
    if (!cached) {
      notify('El archivo ya no está en caché local temporal. Procesa nuevamente la imagen original.', 'warning');
      return;
    }
    triggerBlobDownload(cached.blob, cached.name || fallbackName);
  }

  async function handleRedownloadBatch(historyId: string) {
    const blobs = await getCachedBlobsForHistory(historyId);
    if (blobs.length === 0) {
      notify('No hay archivos locales almacenados para este lote.', 'warning');
      return;
    }
    await downloadFilesAsZip(
      blobs.map((b) => ({ name: b.name, blob: b.blob })),
      `pixelforge-lote-${historyId.slice(0, 6)}.zip`
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">HISTORIAL LOCAL · INDEXEDDB</div>
          <h1>Mis procesos</h1>
          <p>
            Registro persistente en tu navegador con fecha, peso original/final, porcentaje de
            ahorro y re-descarga cuando los archivos siguen disponibles localmente.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={14} /> Limpiar historial
          </button>
        )}
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
            <div className="input-with-icon" style={{ width: 'min(340px, 100%)' }}>
              <Search size={15} />
              <input
                placeholder="Buscar por herramienta o nombre de archivo…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['all', 'image', 'pdf'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`btn btn-sm ${categoryFilter === cat ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat === 'all' ? 'Todos' : cat === 'image' ? 'Image Tools' : 'PDF Tools'}
                </button>
              ))}
            </div>
          </div>
          <span className="pill">{filtered.length} registro(s)</span>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <History size={22} />
            </div>
            <b>Sin registros en tu historial</b>
            <span>
              Tus procesos de optimización, conversión, redimensionado y edición aparecerán aquí
              automáticamente.
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((rec) => {
              const isOpen = expandedId === rec.id;
              const hasAnyCached = rec.files.some((f) => f.hasLocalBlob);

              return (
                <div
                  key={rec.id}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 11,
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '13px 16px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setExpandedId(isOpen ? null : rec.id)}
                      aria-label="Ver detalles del proceso"
                    >
                      {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>

                    <div style={{ flex: 1, minWidth: 180 }}>
                      <b style={{ display: 'block', fontSize: 13, color: 'var(--text-primary)' }}>
                        {rec.toolLabel} · {rec.fileCount} archivo(s)
                      </b>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatDateTime(rec.createdAt)} · {mimeToLabel(rec.format)} · Calidad{' '}
                        {rec.quality}%
                      </span>
                    </div>

                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {formatBytes(rec.totalOriginalSize)} →{' '}
                      <b style={{ color: 'var(--accent-emerald)' }}>
                        {formatBytes(rec.totalOutputSize)}
                      </b>
                    </div>

                    <span className={`pill ${rec.savingsPercent >= 0 ? 'emerald' : 'amber'}`}>
                      {rec.savingsPercent >= 0
                        ? `-${rec.savingsPercent}%`
                        : `+${Math.abs(rec.savingsPercent)}%`}
                    </span>

                    <div style={{ display: 'flex', gap: 6 }}>
                      {hasAnyCached && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleRedownloadBatch(rec.id)}
                          title="Volver a descargar resultados disponibles localmente"
                        >
                          <PackageCheck size={14} /> ZIP
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={async () => {
                          await removeHistoryItem(rec.id);
                          notify('Registro eliminado del historial.', 'info');
                        }}
                        title="Eliminar registro"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div
                      style={{
                        borderTop: '1px solid var(--border-subtle)',
                        background: 'var(--bg-surface)',
                        padding: '10px 16px',
                      }}
                    >
                      <div className="data-table-wrap">
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Archivo resultante</th>
                              <th>Dimensiones</th>
                              <th>Original</th>
                              <th>Final</th>
                              <th>Descarga local</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rec.files.map((f) => (
                              <tr key={f.id}>
                                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                  {f.outputName}
                                </td>
                                <td>
                                  {f.width} × {f.height}
                                </td>
                                <td>{formatBytes(f.originalSize)}</td>
                                <td style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>
                                  {formatBytes(f.outputSize)}
                                </td>
                                <td>
                                  {f.hasLocalBlob ? (
                                    <button
                                      type="button"
                                      className="btn btn-ghost btn-sm"
                                      onClick={() => handleRedownloadFile(f.id, f.outputName)}
                                    >
                                      <ArrowDownToLine size={13} /> Descargar
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                      Solo registro
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmClear}
        danger
        title="Limpiar todo el historial"
        description="Se eliminarán todos los registros de procesamiento y copias temporales almacenadas en IndexedDB de este navegador. Esta acción no afecta a tus archivos originales."
        confirmLabel="Sí, limpiar historial"
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          await clearHistory();
          setConfirmClear(false);
          notify('Historial local vaciado correctamente.', 'success');
        }}
      />
    </div>
  );
}
