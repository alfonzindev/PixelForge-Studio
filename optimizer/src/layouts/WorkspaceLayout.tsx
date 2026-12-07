import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Brain,
  Crop,
  EyeOff,
  FileText,
  Files,
  Gauge,
  History,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Scaling,
  ScanText,
  Scissors,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useApp } from '../app/AppContext';
import { PDF_TOOLS_REGISTRY } from '../modules/pdf-tools/registry';

interface NavEntry {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  end?: boolean;
}

const ROUTE_TITLES: Record<string, string> = {
  '/app': 'Resumen del espacio',
  '/app/dashboard': 'Resumen del espacio',
  '/app/optimizer': 'Optimizador de imágenes',
  '/app/converter': 'Conversor de formatos',
  '/app/resizer': 'Redimensionador',
  '/app/compressor': 'Compresor avanzado',
  '/app/editor': 'Editor de imágenes',
  '/app/batch': 'Procesamiento por lotes',
  '/app/pdf-tools': 'PDF Tools',
  '/app/history': 'Mis procesos',
  '/app/favorites': 'Favoritos',
  '/app/preferences': 'Preferencias',
  '/app/account': 'Mi cuenta',
};

export function WorkspaceLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user, logout, preferences, updatePreferences, history, favorites } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const pdfToolMatch = PDF_TOOLS_REGISTRY.find((t) => t.route === location.pathname);
  const currentTitle = pdfToolMatch
    ? `PDF Tools / ${pdfToolMatch.title}`
    : (ROUTE_TITLES[location.pathname] ?? 'Espacio de trabajo');

  const imageTools: NavEntry[] = [
    { to: '/app/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
    { to: '/app/optimizer', label: 'Optimizador', icon: <SlidersHorizontal size={17} /> },
    { to: '/app/converter', label: 'Conversor', icon: <RefreshCw size={17} /> },
    { to: '/app/resizer', label: 'Redimensionador', icon: <Scaling size={17} /> },
    { to: '/app/compressor', label: 'Compresor avanzado', icon: <Gauge size={17} /> },
    { to: '/app/editor', label: 'Editor de imágenes', icon: <Crop size={17} /> },
    { to: '/app/batch', label: 'Procesamiento por lotes', icon: <Layers size={17} /> },
  ];

  const pdfToolsNav: NavEntry[] = [
    {
      to: '/app/pdf-tools',
      label: 'Todas las PDF Tools',
      icon: <FileText size={17} />,
      badge: PDF_TOOLS_REGISTRY.length,
      end: true,
    },
    { to: '/app/pdf-tools/merge', label: 'Unir PDF', icon: <Layers size={17} /> },
    { to: '/app/pdf-tools/split', label: 'Dividir PDF', icon: <Scissors size={17} /> },
    { to: '/app/pdf-tools/compress', label: 'Comprimir PDF', icon: <Gauge size={17} /> },
    { to: '/app/pdf-tools/ocr', label: 'OCR PDF', icon: <ScanText size={17} /> },
    { to: '/app/pdf-tools/protect', label: 'Proteger PDF', icon: <Lock size={17} /> },
    { to: '/app/pdf-tools/redact', label: 'Censurar PDF', icon: <EyeOff size={17} /> },
    { to: '/app/pdf-tools/summarize', label: 'PDF Intelligence', icon: <Brain size={17} /> },
  ];

  const personalItems: NavEntry[] = [
    { to: '/app/history', label: 'Mis procesos', icon: <History size={17} />, badge: history.length || undefined },
    { to: '/app/favorites', label: 'Favoritos', icon: <Star size={17} />, badge: favorites.length || undefined },
    { to: '/app/preferences', label: 'Preferencias', icon: <Settings size={17} /> },
    { to: '/app/account', label: 'Mi cuenta', icon: <UserCircle2 size={17} /> },
  ];

  function handleLogout() {
    logout();
    navigate('/');
  }

  function toggleTheme() {
    void updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' });
  }

  return (
    <div className="workspace-shell">
      <div
        className={`sidebar-overlay ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
      />

      <aside className={`app-sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="sidebar-header">
          <NavLink to="/app/dashboard" onClick={() => setDrawerOpen(false)}>
            <Logo />
          </NavLink>
          <button
            type="button"
            className="icon-button sidebar-close-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav-scroll">
          <div className="sidebar-section-label">Image Tools</div>
          {imageTools.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `side-nav-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="side-badge">{item.badge}</span>}
            </NavLink>
          ))}

          <div className="sidebar-section-label">PDF Tools</div>
          {pdfToolsNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `side-nav-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="side-badge">{item.badge}</span>}
            </NavLink>
          ))}

          <div className="sidebar-section-label">Mi espacio</div>
          {personalItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) => `side-nav-item ${isActive ? 'active' : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && <span className="side-badge">{item.badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="privacy-card-mini">
            <ShieldCheck size={17} />
            <b>Privacidad garantizada</b>
            <span>Tus imágenes y PDFs se procesan únicamente en tu dispositivo.</span>
          </div>

          <div className="user-mini-row">
            <div className="user-avatar">
              {(user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
            </div>
            <div className="user-mini-meta">
              <b>{user?.name || 'Usuario'}</b>
              <span>{user?.email}</span>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={handleLogout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-button mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir navegación"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-breadcrumb">
              <span>PIXELFORGE</span>
              <span>/</span>
              {currentTitle}
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-button"
              onClick={toggleTheme}
              title={preferences.theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              aria-label="Cambiar tema"
            >
              {preferences.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <NavLink to="/app/history" className="btn btn-ghost btn-sm">
              <Files size={14} />
              Historial ({history.length})
            </NavLink>

            <button
              type="button"
              className="icon-button"
              onClick={handleLogout}
              title="Salir"
              aria-label="Cerrar sesión"
            >
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <div className="workspace-scroll">
          <div className="workspace-container">
            <Outlet />
            <footer className="workspace-footer">
              <span>PixelForge Studio v2.1 · Image Tools + PDF Tools 100% locales</span>
              <span>Cero archivos enviados a servidores externos</span>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
