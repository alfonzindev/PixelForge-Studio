import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Ban,
  Briefcase,
  Megaphone,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAdmin } from '../../app/AdminContext';
import { DemoBanner } from '../../components/DemoBanner';
import { formatDateTime } from '../../utils/format';

const PERIOD_SERIES = {
  '7d': [
    { label: 'Lun', activeUsers: 142, signups: 14, sessions: 380 },
    { label: 'Mar', activeUsers: 168, signups: 19, sessions: 440 },
    { label: 'Mié', activeUsers: 159, signups: 12, sessions: 410 },
    { label: 'Jue', activeUsers: 194, signups: 27, sessions: 530 },
    { label: 'Vie', activeUsers: 210, signups: 31, sessions: 590 },
    { label: 'Sáb', activeUsers: 185, signups: 22, sessions: 495 },
    { label: 'Dom', activeUsers: 226, signups: 29, sessions: 620 },
  ],
  '30d': [
    { label: 'Sem 1', activeUsers: 610, signups: 84, sessions: 1920 },
    { label: 'Sem 2', activeUsers: 720, signups: 102, sessions: 2310 },
    { label: 'Sem 3', activeUsers: 805, signups: 118, sessions: 2680 },
    { label: 'Sem 4', activeUsers: 940, signups: 146, sessions: 3120 },
  ],
  '90d': [
    { label: 'Oct', activeUsers: 1820, signups: 290, sessions: 6400 },
    { label: 'Nov', activeUsers: 2390, signups: 375, sessions: 8150 },
    { label: 'Dic', activeUsers: 2980, signups: 450, sessions: 9920 },
  ],
};

export function AdminDashboardPage() {
  const { users, ads, subscriptions, auditLogs } = useAdmin();
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('7d');

  const metrics = useMemo(() => {
    const active = users.filter((u) => u.status === 'active').length;
    const suspended = users.filter((u) => u.status === 'suspended').length;
    const customers = users.filter((u) => u.plan !== 'free').length;
    const recentSignups = users.filter((u) => {
      const diff = Date.now() - new Date(u.createdAt).getTime();
      return diff <= 30 * 24 * 60 * 60 * 1000;
    }).length;
    const activeAds = ads.filter((a) => a.active).length;
    const totalSessions = users.reduce((acc, u) => acc + u.localSessionsCount, 0);
    return { active, suspended, customers, recentSignups, activeAds, totalSessions };
  }, [users, ads]);

  const series = PERIOD_SERIES[period];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">PANEL EJECUTIVO</div>
          <h1>Dashboard administrativo</h1>
          <p>Visión consolidada de usuarios, clientes, campañas publicitarias y salud operativa.</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['7d', '30d', '90d'] as const).map((p) => (
            <button
              type="button"
              key={p}
              className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setPeriod(p)}
            >
              {p === '7d' ? 'Últimos 7 días' : p === '30d' ? 'Últimos 30 días' : 'Trimestre (90d)'}
            </button>
          ))}
        </div>
      </div>

      <DemoBanner />

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-head">
            <span>Usuarios registrados</span>
            <span className="kpi-icon">
              <Users size={16} />
            </span>
          </div>
          <strong className="kpi-value">{users.length}</strong>
          <span className="kpi-sub">Total en directorio de cuentas</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Usuarios activos</span>
            <span className="kpi-icon emerald">
              <UserCheck size={16} />
            </span>
          </div>
          <strong className="kpi-value">{metrics.active}</strong>
          <span className="kpi-sub">
            {users.length ? Math.round((metrics.active / users.length) * 100) : 0}% de la base total
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Usuarios suspendidos</span>
            <span className="kpi-icon danger">
              <Ban size={16} />
            </span>
          </div>
          <strong className="kpi-value">{metrics.suspended}</strong>
          <span className="kpi-sub">Acceso restringido al conectar backend</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Nuevos registros (30d)</span>
            <span className="kpi-icon sky">
              <UserPlus size={16} />
            </span>
          </div>
          <strong className="kpi-value">+{metrics.recentSignups}</strong>
          <span className="kpi-sub">Altas recientes en plataforma</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Clientes (Pro / Enterprise)</span>
            <span className="kpi-icon">
              <Briefcase size={16} />
            </span>
          </div>
          <strong className="kpi-value">{metrics.customers}</strong>
          <span className="kpi-sub">{subscriptions.filter((s) => s.status === 'active').length} suscripciones activas</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Actividad de sesiones</span>
            <span className="kpi-icon emerald">
              <Activity size={16} />
            </span>
          </div>
          <strong className="kpi-value">{metrics.totalSessions}</strong>
          <span className="kpi-sub">Sesiones locales reportadas (demo)</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Anuncios publicados</span>
            <span className="kpi-icon amber">
              <Megaphone size={16} />
            </span>
          </div>
          <strong className="kpi-value">{metrics.activeAds}</strong>
          <span className="kpi-sub">de {ads.length} campañas totales</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-head">
            <span>Indicador de retención</span>
            <span className="kpi-icon sky">
              <TrendingUp size={16} />
            </span>
          </div>
          <strong className="kpi-value">94.2%</strong>
          <span className="kpi-sub">Indicador de demostración</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Actividad y usuarios activos por periodo</h2>
              <p>Serie ilustrativa de demostración lista para enlazarse a telemetría real en Firestore.</p>
            </div>
            <span className="pill amber">Datos de demostración</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ left: -16, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="admUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5b68df" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#5b68df" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="admSessions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#269274" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#269274" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="activeUsers" name="Usuarios activos" stroke="#5b68df" strokeWidth={2.5} fill="url(#admUsers)" />
                <Area type="monotone" dataKey="sessions" name="Sesiones" stroke="#269274" strokeWidth={2.5} fill="url(#admSessions)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Nuevos registros</h2>
              <p>Comparación por intervalo seleccionado (demo).</p>
            </div>
            <span className="pill indigo">{period}</span>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="signups" name="Registros" fill="#3c7ec2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Últimos eventos de auditoría</h2>
            <p>Acciones administrativas registradas recientemente en el centro de control.</p>
          </div>
          <Link to="/activity-logs" className="btn btn-ghost btn-sm">
            Ver auditoría completa <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Administrador</th>
                <th>Acción</th>
                <th>Objetivo</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.slice(0, 6).map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.timestamp)}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{log.actorEmail}</td>
                  <td>
                    <span className="pill indigo">{log.action}</span>
                  </td>
                  <td>{log.target}</td>
                  <td>{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
