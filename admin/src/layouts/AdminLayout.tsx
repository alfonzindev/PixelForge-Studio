import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  ScrollText,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AdminLogo } from '../components/AdminLogo';
import { useAdmin } from '../app/AdminContext';
import { ROLE_LABELS } from '../services/permissions';
import { getAdminConfig } from '../services/firebaseConfig';

const TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard administrativo',
  '/users': 'Gestión de usuarios',
  '/customers': 'Gestión de clientes',
  '/advertisements': 'Publicidad y campañas',
  '/subscriptions': 'Planes y suscripciones',
  '/analytics': 'Analítica de plataforma',
  '/activity-logs': 'Registros y auditoría',
  '/reports': 'Reportes exportables',
  '/roles-permissions': 'Roles y permisos',
  '/settings': 'Configuración del sistema',
};

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { admin, logout, theme, toggleTheme, users, ads, auditLogs } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const config = getAdminConfig();

  const currentTitle = TITLES[location.pathname] ?? 'Centro de Administración';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="admin-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`admin-sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-head">
          <NavLink to="/dashboard" onClick={() => setDrawerOpen(false)}>
            <AdminLogo />
          </NavLink>
          <button
            type="button"
            className="icon-button mobile-only"
            style={{ color: '#c3d0e3' }}
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav-scroll" aria-label="Navegación administrativa">
          <div className="admin-nav-label">Resumen</div>
          <NavLink
            to="/dashboard"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <LayoutDashboard size={17} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/analytics"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <BarChart3 size={17} />
            <span>Analítica</span>
          </NavLink>

          <div className="admin-nav-label">Operaciones</div>
          <NavLink
            to="/users"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <Users size={17} />
            <span>Usuarios</span>
            <span className="admin-nav-badge">{users.length}</span>
          </NavLink>
          <NavLink
            to="/customers"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <Briefcase size={17} />
            <span>Clientes</span>
          </NavLink>
          <NavLink
            to="/advertisements"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <Megaphone size={17} />
            <span>Publicidad</span>
            <span className="admin-nav-badge">{ads.filter((a) => a.active).length}</span>
          </NavLink>
          <NavLink
            to="/subscriptions"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <CreditCard size={17} />
            <span>Planes y suscripciones</span>
          </NavLink>

          <div className="admin-nav-label">Gobernanza</div>
          <NavLink
            to="/activity-logs"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <ScrollText size={17} />
            <span>Auditoría y logs</span>
            <span className="admin-nav-badge">{auditLogs.length}</span>
          </NavLink>
          <NavLink
            to="/reports"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <FileSpreadsheet size={17} />
            <span>Reportes</span>
          </NavLink>
          <NavLink
            to="/roles-permissions"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <Shield size={17} />
            <span>Roles y permisos</span>
          </NavLink>
          <NavLink
            to="/settings"
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
          >
            <Settings size={17} />
            <span>Configuración</span>
          </NavLink>
        </nav>

        <div className="admin-sidebar-foot">
          <div className="admin-avatar">
            {(admin?.name?.[0] || 'A').toUpperCase()}
          </div>
          <div className="admin-user-meta">
            <b>{admin?.name}</b>
            <span>{admin ? ROLE_LABELS[admin.role] : ''}</span>
          </div>
          <button
            type="button"
            className="icon-button"
            style={{ color: '#9ab0cc' }}
            onClick={handleLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="icon-button mobile-only"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir navegación"
            >
              <Menu size={20} />
            </button>
            <div className="admin-crumb">
              <span>ADMIN /</span>
              {currentTitle}
            </div>
          </div>

          <div className="admin-topbar-right">
            <span className={`pill ${config.backendMode === 'firebase' ? 'emerald' : 'amber'}`}>
              {config.backendMode === 'firebase' ? 'Firebase Producción' : 'Modo Demostración'}
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={toggleTheme}
              title="Cambiar tema"
              aria-label="Cambiar tema"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
            >
              <LogOut size={14} /> Salir
            </button>
          </div>
        </header>

        <div className="admin-scroll">
          <div className="admin-container">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
