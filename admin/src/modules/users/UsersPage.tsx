import { useMemo, useState } from 'react';
import { Ban, Eye, PowerOff, RotateCcw, Search, ShieldAlert, UserCheck, X } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { hasPermission } from '../../services/permissions';
import type { AccountStatus, PlanTier, PlatformUser } from '../../types';
import { formatDate, formatDateTime } from '../../utils/format';

export function UsersPage() {
  const { admin, users, updateUserStatus } = useAdmin();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [planFilter, setPlanFilter] = useState<'all' | PlanTier>('all');
  const [selectedUser, setSelectedUser] = useState<PlatformUser | null>(null);

  const canSuspend = hasPermission(admin?.role, 'users:suspend');
  const canDeactivate = hasPermission(admin?.role, 'users:deactivate');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (planFilter !== 'all' && u.plan !== planFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.company ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, query, statusFilter, planFilter]);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">DIRECTORIO DE CUENTAS</div>
          <h1>Gestión de usuarios</h1>
          <p>
            Busca, filtra por estado o plan, consulta perfiles y administra suspensiones o
            reactivaciones.
          </p>
        </div>
      </div>

      <div className="info-callout" style={{ marginBottom: 18 }}>
        <ShieldAlert size={17} />
        <div>
          <b>Aplicación real de suspensiones:</b> al conectar Firebase Authentication y Cloud
          Functions, suspender o desactivar una cuenta actualiza el campo <code>status</code> en
          Firestore y ejecuta <code>admin.auth().updateUser(uid, &#123; disabled: true &#125;)</code>{' '}
          junto con revocación de refresh tokens. Nunca se confía en validaciones solo visuales.
        </div>
      </div>

      <section className="panel">
        <div className="toolbar">
          <div className="search-input">
            <Search size={15} />
            <input
              placeholder="Buscar por nombre, correo o empresa…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ width: 160 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | AccountStatus)}
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="suspended">Suspendidos</option>
              <option value="deactivated">Desactivados</option>
            </select>

            <select
              className="select"
              style={{ width: 150 }}
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as 'all' | PlanTier)}
            >
              <option value="all">Todos los planes</option>
              <option value="free">Gratuito</option>
              <option value="pro">Profesional</option>
              <option value="enterprise">Empresarial</option>
            </select>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Plan</th>
                <th>Registro</th>
                <th>Actividad</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td>
                    <b style={{ display: 'block', color: 'var(--text-primary)' }}>{user.name}</b>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {user.email} {user.company ? `· ${user.company}` : ''}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`pill ${
                        user.plan === 'enterprise'
                          ? 'indigo'
                          : user.plan === 'pro'
                            ? 'sky'
                            : ''
                      }`}
                    >
                      {user.plan === 'enterprise'
                        ? 'Enterprise'
                        : user.plan === 'pro'
                          ? 'Pro'
                          : 'Gratuito'}
                    </span>
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <span>{user.localSessionsCount} sesiones</span>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Última: {formatDate(user.lastActiveAt)}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`pill ${
                        user.status === 'active'
                          ? 'emerald'
                          : user.status === 'suspended'
                            ? 'danger'
                            : 'amber'
                      }`}
                    >
                      {user.status === 'active'
                        ? 'Activa'
                        : user.status === 'suspended'
                          ? 'Suspendida'
                          : 'Desactivada'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setSelectedUser(user)}
                      >
                        <Eye size={13} /> Perfil
                      </button>

                      {user.status === 'active' && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={!canSuspend}
                          title={!canSuspend ? 'Tu rol no tiene permiso para suspender cuentas' : ''}
                          onClick={() =>
                            updateUserStatus(user.id, 'suspended', 'Suspensión manual desde panel')
                          }
                        >
                          <Ban size={13} /> Suspender
                        </button>
                      )}

                      {user.status === 'suspended' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!canSuspend}
                          onClick={() =>
                            updateUserStatus(user.id, 'active', 'Cuenta restaurada por administración')
                          }
                        >
                          <RotateCcw size={13} /> Restaurar
                        </button>
                      )}

                      {user.status === 'deactivated' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!canDeactivate}
                          onClick={() =>
                            updateUserStatus(user.id, 'active', 'Cuenta reactivada')
                          }
                        >
                          <UserCheck size={13} /> Activar
                        </button>
                      )}

                      {user.status !== 'deactivated' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={!canDeactivate}
                          title={!canDeactivate ? 'Tu rol no permite desactivar cuentas' : 'Desactivar usuario'}
                          onClick={() =>
                            updateUserStatus(user.id, 'deactivated', 'Desactivación administrativa')
                          }
                        >
                          <PowerOff size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedUser && (
        <div className="modal-backdrop" onClick={() => setSelectedUser(null)}>
          <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">PERFIL DE USUARIO</div>
                <h2>{selectedUser.name}</h2>
              </div>
              <button type="button" className="icon-button" onClick={() => setSelectedUser(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="grid-equal-2" style={{ marginBottom: 16 }}>
              <div className="panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                  <div><b>Correo:</b> {selectedUser.email}</div>
                  <div><b>Empresa:</b> {selectedUser.company || 'Particular'}</div>
                  <div><b>País:</b> {selectedUser.country}</div>
                  <div><b>Plan:</b> {selectedUser.plan.toUpperCase()}</div>
                </div>
              </div>
              <div className="panel" style={{ padding: 14 }}>
                <div style={{ fontSize: 12, lineHeight: 1.8 }}>
                  <div><b>Estado:</b> {selectedUser.status}</div>
                  <div><b>Registro:</b> {formatDateTime(selectedUser.createdAt)}</div>
                  <div><b>Última actividad:</b> {formatDateTime(selectedUser.lastActiveAt)}</div>
                  <div><b>Sesiones locales:</b> {selectedUser.localSessionsCount}</div>
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: 14, marginBottom: 10 }}>Historial administrativo</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {selectedUser.adminHistory.map((item) => (
                <div
                  key={item.id}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    background: 'var(--bg-subtle)',
                    fontSize: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span>
                    <b>{item.action}</b> · <span style={{ color: 'var(--text-muted)' }}>{item.actor}</span>
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>{formatDateTime(item.date)}</span>
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-primary" onClick={() => setSelectedUser(null)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
