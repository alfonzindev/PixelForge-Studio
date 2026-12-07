import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import type { AuditActionType } from '../../types';
import { downloadTextFile, formatDateTime, toCsv } from '../../utils/format';

export function ActivityLogsPage() {
  const { auditLogs } = useAdmin();
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (actionFilter !== 'all' && entry.action !== actionFilter) return false;
      if (!q) return true;
      return (
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, query, actionFilter]);

  function exportCsv() {
    const csv = toCsv(
      ['Fecha', 'Administrador', 'Rol', 'Acción', 'Objetivo', 'Detalles', 'Entorno'],
      filtered.map((l) => [
        l.timestamp,
        l.actorEmail,
        l.actorRole,
        l.action,
        l.target,
        l.details,
        l.environment,
      ])
    );
    downloadTextFile(csv, 'pixelforge-auditoria.csv');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">TRAZABILIDAD ADMINISTRATIVA</div>
          <h1>Registros y auditoría</h1>
          <p>
            Bitácora inmutable de inicios de sesión, suspensiones, reactivaciones, creación/edición
            de anuncios y cambios de configuración.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={exportCsv}>
          <Download size={15} /> Exportar CSV
        </button>
      </div>

      <section className="panel">
        <div className="toolbar">
          <div className="search-input">
            <Search size={15} />
            <input
              placeholder="Filtrar por administrador, objetivo o detalle…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 220 }}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
          >
            <option value="all">Todas las acciones</option>
            <option value="ADMIN_LOGIN">Inicios de sesión</option>
            <option value="USER_SUSPENDED">Suspensiones de cuentas</option>
            <option value="USER_ACTIVATED">Reactivaciones</option>
            <option value="USER_DEACTIVATED">Desactivaciones</option>
            <option value="AD_CREATED">Anuncios creados</option>
            <option value="AD_UPDATED">Anuncios editados</option>
            <option value="AD_DELETED">Anuncios eliminados</option>
            <option value="ROLE_UPDATED">Cambios de roles</option>
            <option value="SETTINGS_UPDATED">Cambios de configuración</option>
          </select>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Actor</th>
                <th>Acción</th>
                <th>Objetivo</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(entry.timestamp)}</td>
                  <td>
                    <b style={{ display: 'block', color: 'var(--text-primary)' }}>{entry.actorEmail}</b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{entry.actorRole}</span>
                  </td>
                  <td>
                    <span className="pill indigo">{entry.action}</span>
                  </td>
                  <td style={{ fontWeight: 600 }}>{entry.target}</td>
                  <td>{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
