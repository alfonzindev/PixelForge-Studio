import { useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, Star, Trash2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import type { ToolId } from '../../types';
import { formatDateTime } from '../../utils/format';

const QUICK_TOOL_PINS: Array<{ tool: ToolId; title: string; description: string }> = [
  { tool: 'optimizer', title: 'Optimizador de imágenes', description: 'Flujo general de compresión.' },
  { tool: 'converter', title: 'Conversor de formatos', description: 'WebP, AVIF, JPEG y PNG.' },
  { tool: 'resizer', title: 'Redimensionador', description: 'Dimensiones exactas o porcentaje.' },
  { tool: 'compressor', title: 'Compresor avanzado', description: 'Perfiles para e-commerce y web.' },
  { tool: 'editor', title: 'Editor de imágenes', description: 'Recorte, rotación y ajustes.' },
  { tool: 'batch', title: 'Procesamiento por lotes', description: 'Carpetas con renombrado automático.' },
];

const TOOL_ROUTES: Partial<Record<ToolId, string>> = {
  dashboard: '/app/dashboard',
  optimizer: '/app/optimizer',
  converter: '/app/converter',
  resizer: '/app/resizer',
  compressor: '/app/compressor',
  editor: '/app/editor',
  batch: '/app/batch',
  'pdf-tools': '/app/pdf-tools',
  history: '/app/history',
  favorites: '/app/favorites',
  preferences: '/app/preferences',
  account: '/app/account',
};

export function FavoritesPage() {
  const { favorites, addFavorite, removeFavorite, setPendingPreset, notify } = useApp();
  const navigate = useNavigate();

  async function pinTool(pin: (typeof QUICK_TOOL_PINS)[number]) {
    if (favorites.some((f) => f.kind === 'tool' && f.tool === pin.tool)) {
      notify('Esa herramienta ya está fijada en tus favoritos.', 'info');
      return;
    }
    await addFavorite({
      kind: 'tool',
      title: pin.title,
      description: pin.description,
      tool: pin.tool,
    });
    notify(`"${pin.title}" añadida a Favoritos.`, 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">ACCESOS Y CONFIGURACIONES GUARDADAS</div>
          <h1>Favoritos</h1>
          <p>Guarda tus herramientas frecuentes y configuraciones personalizadas para aplicarlas en un clic.</p>
        </div>
      </div>

      <section className="panel" style={{ marginBottom: 20 }}>
        <div className="panel-heading">
          <div>
            <h2>Fijar herramienta rápida</h2>
            <p>Añade accesos directos permanentes a tus módulos favoritos.</p>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {QUICK_TOOL_PINS.map((pin) => (
            <button
              type="button"
              key={pin.tool}
              className="btn btn-ghost btn-sm"
              onClick={() => pinTool(pin)}
            >
              <Plus size={14} /> {pin.title}
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Mis favoritos ({favorites.length})</h2>
            <p>También puedes guardar configuraciones desde el Optimizador, Redimensionador o Compresor.</p>
          </div>
        </div>

        {favorites.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Star size={22} />
            </div>
            <b>Todavía no has guardado favoritos</b>
            <span>
              Fija una herramienta arriba o guarda tus parámetros ideales desde cualquier módulo para
              reutilizarlos al instante.
            </span>
          </div>
        ) : (
          <div className="shortcut-grid" style={{ marginBottom: 0 }}>
            {favorites.map((fav) => (
              <div
                key={fav.id}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 12,
                  padding: 18,
                  background: 'var(--bg-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`pill ${fav.kind === 'preset' ? 'violet' : 'sky'}`}>
                    {fav.kind === 'preset' ? 'Configuración' : 'Herramienta'}
                  </span>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => removeFavorite(fav.id)}
                    aria-label="Eliminar favorito"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div>
                  <h3 style={{ fontSize: 15 }}>{fav.title}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    {fav.description}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 8,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {formatDateTime(fav.createdAt)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      if (fav.config) {
                        setPendingPreset({ tool: fav.tool, config: fav.config, title: fav.title });
                      }
                      navigate(TOOL_ROUTES[fav.tool] ?? '/app/optimizer');
                    }}
                  >
                    Abrir
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
