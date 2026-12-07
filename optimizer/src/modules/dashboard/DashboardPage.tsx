import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Crop,
  FileImage,
  FileText,
  Gauge,
  HardDrive,
  History,
  Layers,
  RefreshCw,
  Scaling,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { calcSavingsPercent, formatBytes, formatDateTime, mimeToLabel } from '../../utils/format';
import { fetchActiveAds } from '../../services/adsService';
import type { PublicAdCampaign } from '../../types';

const TOOL_SHORTCUTS = [
  {
    to: '/app/optimizer',
    title: 'Optimizador de imágenes',
    description: 'Compresión inteligente individual o por carpetas con comparador visual.',
    icon: <SlidersHorizontal size={19} />,
    tone: 'sky',
  },
  {
    to: '/app/converter',
    title: 'Conversor de formatos',
    description: 'Convierte lotes entre JPG, JPEG, PNG, WebP y AVIF al instante.',
    icon: <RefreshCw size={19} />,
    tone: 'violet',
  },
  {
    to: '/app/resizer',
    title: 'Redimensionador',
    description: 'Medidas personalizadas, escala porcentual y presets para redes y web.',
    icon: <Scaling size={19} />,
    tone: 'emerald',
  },
  {
    to: '/app/compressor',
    title: 'Compresor avanzado',
    description: 'Perfiles calibrados para e-commerce, redes sociales y Core Web Vitals.',
    icon: <Gauge size={19} />,
    tone: 'amber',
  },
  {
    to: '/app/editor',
    title: 'Editor de imágenes',
    description: 'Recorta, rota, invierte y ajusta brillo, contraste y saturación.',
    icon: <Crop size={19} />,
    tone: 'sky',
  },
  {
    to: '/app/batch',
    title: 'Procesamiento por lotes',
    description: 'Encadena redimensionado, compresión, formato y renombrado automático.',
    icon: <Layers size={19} />,
    tone: 'violet',
  },
  {
    to: '/app/pdf-tools',
    title: 'PDF Tools (32 herramientas)',
    description: 'Unir, dividir, comprimir, OCR, convertir, editar, cifrar, censurar y resumir PDFs localmente.',
    icon: <FileText size={19} />,
    tone: 'emerald',
  },
];

export function DashboardPage() {
  const { user, history } = useApp();
  const navigate = useNavigate();
  const [promoCard, setPromoCard] = useState<PublicAdCampaign | null>(null);

  useEffect(() => {
    void fetchActiveAds('dashboard_card').then((ads) => setPromoCard(ads[0] ?? null));
  }, []);

  const stats = useMemo(() => {
    const totalImages = history.reduce((acc, rec) => acc + rec.fileCount, 0);
    const totalOriginal = history.reduce((acc, rec) => acc + rec.totalOriginalSize, 0);
    const totalOptimized = history.reduce((acc, rec) => acc + rec.totalOutputSize, 0);
    const savingsPercent = calcSavingsPercent(totalOriginal, totalOptimized);
    return { totalImages, totalOriginal, totalOptimized, savingsPercent };
  }, [history]);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">PANEL DE ACTIVIDAD</div>
          <h1>Hola, {user?.name?.split(' ')[0] || 'Creador'}</h1>
          <p>Resumen acumulado de tus optimizaciones guardadas localmente en este dispositivo.</p>
        </div>
        <div className="page-header-actions">
          <span className="privacy-badge">
            <ShieldCheck size={15} />
            Tus archivos nunca salen de tu dispositivo
          </span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/app/optimizer')}
          >
            Nueva optimización
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-head">
            <span>Imágenes procesadas</span>
            <span className="stat-icon">
              <FileImage size={16} />
            </span>
          </div>
          <strong className="stat-value">{stats.totalImages}</strong>
          <span className="stat-sub">En {history.length} lotes registrados</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-head">
            <span>Peso original acumulado</span>
            <span className="stat-icon violet">
              <HardDrive size={16} />
            </span>
          </div>
          <strong className="stat-value">{formatBytes(stats.totalOriginal)}</strong>
          <span className="stat-sub">Total de entrada analizado</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-head">
            <span>Peso optimizado acumulado</span>
            <span className="stat-icon emerald">
              <Gauge size={16} />
            </span>
          </div>
          <strong className="stat-value emerald">{formatBytes(stats.totalOptimized)}</strong>
          <span className="stat-sub">
            {stats.totalOriginal > stats.totalOptimized
              ? `${formatBytes(stats.totalOriginal - stats.totalOptimized)} ahorrados`
              : 'Listo para optimizar'}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-card-head">
            <span>Porcentaje de ahorro</span>
            <span className="stat-icon amber">
              <TrendingDown size={16} />
            </span>
          </div>
          <strong className="stat-value emerald">
            {stats.totalImages > 0 ? `${Math.max(0, stats.savingsPercent)}%` : '0%'}
          </strong>
          <span className="stat-sub">Reducción promedio real</span>
        </div>
      </div>

      {promoCard && (
        <div className="ad-banner-strip" style={{ marginBottom: 22 }}>
          <span className="pill violet">NOVEDAD</span>
          {promoCard.imageUrl && <img src={promoCard.imageUrl} alt={promoCard.title} />}
          <div className="ad-banner-copy">
            <b>{promoCard.title}</b>
            <span>{promoCard.description}</span>
          </div>
          {promoCard.targetUrl ? (
            <a
              href={promoCard.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
            >
              Ver más
              <ArrowRight size={14} />
            </a>
          ) : (
            <Link to="/app/compressor" className="btn btn-ghost btn-sm">
              Probar ahora
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}

      {/* Accesos directos a herramientas */}
      <div className="panel-heading" style={{ marginBottom: 14 }}>
        <div>
          <h2>Accesos directos a herramientas</h2>
          <p>Elige el módulo adecuado para tu flujo de trabajo actual.</p>
        </div>
      </div>

      <div className="shortcut-grid">
        {TOOL_SHORTCUTS.map((tool) => (
          <button
            type="button"
            key={tool.to}
            className="shortcut-card"
            onClick={() => navigate(tool.to)}
          >
            <span className={`stat-icon ${tool.tone}`}>{tool.icon}</span>
            <div>
              <h3>{tool.title}</h3>
              <p style={{ marginTop: 4 }}>{tool.description}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Actividad reciente */}
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Actividad reciente</h2>
            <p>Últimos procesos ejecutados en este navegador (persistidos en IndexedDB).</p>
          </div>
          <Link to="/app/history" className="btn btn-ghost btn-sm">
            Ver historial completo
            <ArrowRight size={14} />
          </Link>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <History size={22} />
            </div>
            <b>Aún no tienes actividad registrada</b>
            <span>
              Cuando optimices, conviertas o edites tus imágenes, verás aquí tus métricas de ahorro
              y accesos de re-descarga local.
            </span>
            <Link to="/app/optimizer" className="btn btn-primary btn-sm" style={{ marginTop: 8 }}>
              Ir al Optimizador
            </Link>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Herramienta</th>
                  <th>Archivos</th>
                  <th>Formato</th>
                  <th>Original</th>
                  <th>Final</th>
                  <th>Ahorro</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 6).map((rec) => (
                  <tr key={rec.id}>
                    <td>{formatDateTime(rec.createdAt)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{rec.toolLabel}</td>
                    <td>{rec.fileCount} img</td>
                    <td>
                      <span className="pill sky">{mimeToLabel(rec.format)}</span>
                    </td>
                    <td>{formatBytes(rec.totalOriginalSize)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--accent-emerald)' }}>
                      {formatBytes(rec.totalOutputSize)}
                    </td>
                    <td>
                      <span className={`pill ${rec.savingsPercent >= 0 ? 'emerald' : 'amber'}`}>
                        {rec.savingsPercent >= 0 ? `-${rec.savingsPercent}%` : `+${Math.abs(rec.savingsPercent)}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
