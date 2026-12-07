import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DemoBanner } from '../../components/DemoBanner';
import { useAdmin } from '../../app/AdminContext';

const GROWTH_DATA = [
  { month: 'Jul', totalUsers: 410, proCustomers: 58 },
  { month: 'Ago', totalUsers: 530, proCustomers: 79 },
  { month: 'Sep', totalUsers: 690, proCustomers: 104 },
  { month: 'Oct', totalUsers: 870, proCustomers: 138 },
  { month: 'Nov', totalUsers: 1120, proCustomers: 185 },
  { month: 'Dic', totalUsers: 1410, proCustomers: 242 },
];

const FORMAT_USAGE_DEMO = [
  { format: 'WebP', share: 54 },
  { format: 'JPEG', share: 24 },
  { format: 'PNG', share: 14 },
  { format: 'AVIF', share: 8 },
];

const PIE_COLORS = ['#5b68df', '#269274', '#3c7ec2', '#c78122'];

export function AnalyticsPage() {
  const { users } = useAdmin();

  const statusBreakdown = [
    { name: 'Activos', value: users.filter((u) => u.status === 'active').length },
    { name: 'Suspendidos', value: users.filter((u) => u.status === 'suspended').length },
    { name: 'Desactivados', value: users.filter((u) => u.status === 'deactivated').length },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">TELEMETRÍA Y CRECIMIENTO</div>
          <h1>Analítica de plataforma</h1>
          <p>
            Tendencias de adopción, distribución de planes y formatos preferidos. Las imágenes
            procesadas nunca se inspeccionan ni almacenan en servidores.
          </p>
        </div>
        <span className="pill amber">Gráficos con datos de demostración</span>
      </div>

      <DemoBanner message="Las series históricas de crecimiento y formatos son ilustrativas. La distribución de estados refleja las cuentas actuales del directorio local." />

      <div className="grid-equal-2">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Crecimiento semestral de usuarios y clientes</h2>
              <p>Comparativa mensual acumulada (demo).</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={GROWTH_DATA} margin={{ left: -16, right: 12, top: 8 }}>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="totalUsers" name="Usuarios totales" stroke="#5b68df" strokeWidth={2.5} />
                <Line type="monotone" dataKey="proCustomers" name="Clientes Pro/Enterprise" stroke="#269274" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Preferencia de formatos de salida (%)</h2>
              <p>Distribución agregada de demostración (sin acceso a archivos de usuario).</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={FORMAT_USAGE_DEMO} margin={{ left: -16, right: 12, top: 8 }}>
                <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                <XAxis dataKey="format" tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#7c8ca3', fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="share" name="Participación (%)" fill="#3c7ec2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Estado actual de cuentas del directorio</h2>
            <p>Calculado en tiempo real desde la tabla de usuarios gestionada en este panel.</p>
          </div>
        </div>
        <div className="chart-box" style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusBreakdown}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={86}
                label
              >
                {statusBreakdown.map((entry, idx) => (
                  <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
