import { Check, Shield, ShieldAlert, X } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import {
  hasPermission,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type PermissionKey,
} from '../../services/permissions';
import type { AdminRole } from '../../types';
import { formatDateTime } from '../../utils/format';

const ALL_ROLES: AdminRole[] = ['superadmin', 'admin', 'moderator', 'support'];

const PERMISSION_ROWS: Array<{ key: PermissionKey; label: string }> = [
  { key: 'dashboard:view', label: 'Ver dashboard ejecutivo' },
  { key: 'users:view', label: 'Consultar usuarios y perfiles' },
  { key: 'users:suspend', label: 'Suspender y restaurar usuarios' },
  { key: 'users:deactivate', label: 'Desactivar cuentas' },
  { key: 'customers:edit_notes', label: 'Añadir notas administrativas a clientes' },
  { key: 'ads:manage', label: 'Crear, editar y pausar publicidad' },
  { key: 'subscriptions:manage', label: 'Gestionar planes y suscripciones' },
  { key: 'audit:view', label: 'Consultar registros de auditoría' },
  { key: 'reports:export', label: 'Exportar reportes CSV/JSON' },
  { key: 'roles:manage', label: 'Asignar roles administrativos' },
  { key: 'settings:manage', label: 'Modificar configuración global' },
];

export function RolesPermissionsPage() {
  const { admin, staff, updateStaffRole, toggleStaffActive } = useAdmin();
  const canManageRoles = hasPermission(admin?.role, 'roles:manage');

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">CONTROL DE ACCESO BASADO EN ROLES (RBAC)</div>
          <h1>Roles y permisos</h1>
          <p>
            Define alcances para Superadministrador, Administrador, Moderador y Soporte.
          </p>
        </div>
      </div>

      <div className="info-callout" style={{ marginBottom: 20 }}>
        <ShieldAlert size={17} />
        <div>
          <b>Autorización del lado del servidor:</b> la matriz de permisos controla la interfaz para
          evitar acciones accidentales, pero la seguridad real se garantiza verificando{' '}
          <code>request.auth.token.role</code> en <code>firebase/firestore.rules</code> y en Cloud
          Functions con Firebase Admin SDK.
        </div>
      </div>

      <div className="kpi-grid">
        {ALL_ROLES.map((role) => (
          <div className="kpi-card" key={role}>
            <div className="kpi-head">
              <span>{ROLE_LABELS[role]}</span>
              <span className="kpi-icon">
                <Shield size={15} />
              </span>
            </div>
            <strong className="kpi-value" style={{ fontSize: 18 }}>
              {ROLE_PERMISSIONS[role].length} permisos
            </strong>
            <span className="kpi-sub">{ROLE_DESCRIPTIONS[role]}</span>
          </div>
        ))}
      </div>

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-heading">
          <div>
            <h2>Equipo administrativo</h2>
            <p>Solo el Superadministrador puede modificar roles o deshabilitar accesos del equipo.</p>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Miembro</th>
                <th>Rol asignado</th>
                <th>Último acceso</th>
                <th>Estado</th>
                <th>Control</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((member) => (
                <tr key={member.id}>
                  <td>
                    <b style={{ display: 'block', color: 'var(--text-primary)' }}>{member.name}</b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{member.email}</span>
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ width: 190, height: 34 }}
                      disabled={!canManageRoles || member.id === admin?.id}
                      value={member.role}
                      onChange={(e) => updateStaffRole(member.id, e.target.value as AdminRole)}
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>{formatDateTime(member.lastLoginAt)}</td>
                  <td>
                    <span className={`pill ${member.active ? 'emerald' : 'danger'}`}>
                      {member.active ? 'Habilitado' : 'Deshabilitado'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={!canManageRoles || member.id === admin?.id}
                      onClick={() => toggleStaffActive(member.id)}
                    >
                      {member.active ? 'Deshabilitar' : 'Habilitar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Matriz de permisos por rol</h2>
            <p>Referencia alineada con las reglas de seguridad de Firestore.</p>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Capacidad</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} style={{ textAlign: 'center' }}>
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_ROWS.map((row) => (
                <tr key={row.key}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.label}</td>
                  {ALL_ROLES.map((r) => {
                    const allowed = ROLE_PERMISSIONS[r].includes(row.key);
                    return (
                      <td key={r} style={{ textAlign: 'center' }}>
                        {allowed ? (
                          <Check size={16} color="var(--accent-emerald)" />
                        ) : (
                          <X size={15} color="var(--text-muted)" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
