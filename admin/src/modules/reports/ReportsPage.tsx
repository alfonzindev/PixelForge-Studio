import { Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { hasPermission } from '../../services/permissions';
import { downloadTextFile, toCsv } from '../../utils/format';

export function ReportsPage() {
  const { admin, users, ads, subscriptions, auditLogs, notify } = useAdmin();
  const canExport = hasPermission(admin?.role, 'reports:export');

  function exportUsersCsv() {
    const csv = toCsv(
      ['ID', 'Nombre', 'Correo', 'Empresa', 'Plan', 'Estado', 'País', 'Registro', 'Sesiones'],
      users.map((u) => [
        u.id,
        u.name,
        u.email,
        u.company ?? '',
        u.plan,
        u.status,
        u.country,
        u.createdAt,
        u.localSessionsCount,
      ])
    );
    downloadTextFile(csv, 'pixelforge-usuarios.csv');
    notify('Reporte de usuarios descargado (CSV).', 'success');
  }

  function exportAdsCsv() {
    const csv = toCsv(
      ['ID', 'Título', 'Ubicación', 'Inicio', 'Fin', 'Activa', 'Impresiones (demo)', 'Clics (demo)'],
      ads.map((a) => [
        a.id,
        a.title,
        a.placement,
        a.startDate,
        a.endDate,
        a.active,
        a.impressionsDemo,
        a.clicksDemo,
      ])
    );
    downloadTextFile(csv, 'pixelforge-publicidad.csv');
    notify('Reporte de campañas publicitarias descargado (CSV).', 'success');
  }

  function exportSubscriptionsCsv() {
    const csv = toCsv(
      ['ID', 'Cliente', 'Correo', 'Plan', 'Estado', 'Desde', 'Hasta'],
      subscriptions.map((s) => [
        s.id,
        s.customerName,
        s.customerEmail,
        s.plan,
        s.status,
        s.validFrom,
        s.validUntil,
      ])
    );
    downloadTextFile(csv, 'pixelforge-suscripciones.csv');
    notify('Reporte de suscripciones descargado (CSV).', 'success');
  }

  function exportFullSnapshotJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportedBy: admin?.email,
      counts: {
        users: users.length,
        advertisements: ads.length,
        subscriptions: subscriptions.length,
        auditLogs: auditLogs.length,
      },
      users,
      ads,
      subscriptions,
      auditLogs,
    };
    downloadTextFile(
      JSON.stringify(payload, null, 2),
      'pixelforge-respaldo-operativo.json',
      'application/json;charset=utf-8'
    );
    notify('Resumen operativo completo descargado (JSON).', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">EXPORTACIÓN OPERATIVA</div>
          <h1>Reportes</h1>
          <p>Descarga reportes estructurados en CSV o JSON para auditoría, dirección y cumplimiento.</p>
        </div>
      </div>

      <div className="grid-equal-2">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Directorio de usuarios y estados</h2>
              <p>{users.length} cuentas registradas en la base actual.</p>
            </div>
            <FileSpreadsheet size={20} color="var(--accent-indigo)" />
          </div>
          <button type="button" className="btn btn-primary" disabled={!canExport} onClick={exportUsersCsv}>
            <Download size={15} /> Descargar CSV
          </button>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Campañas de publicidad</h2>
              <p>{ads.length} campañas configuradas con fechas y ubicaciones.</p>
            </div>
            <FileSpreadsheet size={20} color="var(--accent-emerald)" />
          </div>
          <button type="button" className="btn btn-primary" disabled={!canExport} onClick={exportAdsCsv}>
            <Download size={15} /> Descargar CSV
          </button>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Suscripciones y vigencias</h2>
              <p>{subscriptions.length} registros de suscripción activos e históricos.</p>
            </div>
            <FileSpreadsheet size={20} color="var(--accent-sky)" />
          </div>
          <button type="button" className="btn btn-primary" disabled={!canExport} onClick={exportSubscriptionsCsv}>
            <Download size={15} /> Descargar CSV
          </button>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Instantánea operativa completa (JSON)</h2>
              <p>Incluye usuarios, publicidad, suscripciones y bitácora de auditoría.</p>
            </div>
            <FileJson size={20} color="var(--accent-amber)" />
          </div>
          <button type="button" className="btn btn-ghost" disabled={!canExport} onClick={exportFullSnapshotJson}>
            <Download size={15} /> Exportar JSON
          </button>
        </section>
      </div>
    </div>
  );
}
