import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  CloudOff,
  Crop,
  FileImage,
  FolderArchive,
  Gauge,
  Layers,
  LockKeyhole,
  RefreshCw,
  Scaling,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { fetchActiveAds } from '../../services/adsService';
import type { PublicAdCampaign } from '../../types';

const FAQS = [
  {
    q: '¿Mis imágenes se suben a internet o a algún servidor?',
    a: 'Nunca. Aunque accedas a PixelForge Studio desde internet a través de nuestro dominio, toda la decodificación, compresión, recorte y conversión se ejecuta directamente en tu navegador mediante Canvas API y Web Workers. Tus archivos nunca salen de tu equipo.',
  },
  {
    q: '¿Qué formatos de imagen son compatibles?',
    a: 'Puedes importar y convertir entre JPG, JPEG, PNG, WebP y AVIF (cuando tu navegador soporta codificación AVIF nativa). También conservamos la transparencia al exportar en PNG y WebP.',
  },
  {
    q: '¿Qué ocurre si cierro el navegador? ¿Se pierde mi historial?',
    a: 'Tu historial de procesos, configuraciones favoritas y preferencias se guardan localmente en IndexedDB dentro de tu navegador. Al volver, seguirán disponibles, y puedes borrar todos los datos locales en cualquier momento desde Preferencias.',
  },
  {
    q: '¿Puedo optimizar carpetas completas de productos o fotografías?',
    a: 'Sí. Tanto el Optimizador como el módulo de Procesamiento por lotes admiten arrastrar carpetas completas, configurar renombrado automático y descargar todos los resultados empaquetados en un único archivo ZIP.',
  },
  {
    q: '¿Cuál es la diferencia entre los datos de mi cuenta y mis fotografías?',
    a: 'Los datos de cuenta (nombre, correo, plan) se gestionan por separado para darte acceso a tu espacio de trabajo. Tus fotografías originales y optimizadas jamás se almacenan en bases de datos ni en servidores de la nube.',
  },
];

export function LandingPage() {
  const [bannerAd, setBannerAd] = useState<PublicAdCampaign | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    void fetchActiveAds('landing_banner').then((ads) => {
      setBannerAd(ads[0] ?? null);
    });
  }, []);

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="landing-links" aria-label="Secciones principales">
            <a href="#herramientas">Herramientas</a>
            <a href="#beneficios">Ventajas</a>
            <a href="#formatos">Formatos</a>
            <a href="#privacidad">Privacidad</a>
            <a href="#faq">Preguntas frecuentes</a>
          </nav>

          <div className="landing-nav-actions">
            <Link className="btn btn-ghost btn-sm" to="/login">
              Iniciar sesión
            </Link>
            <Link className="btn btn-primary btn-sm" to="/register">
              Registrarse
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="landing-wrap hero-section">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={13} />
              PLATAFORMA PROFESIONAL DE OPTIMIZACIÓN DE IMÁGENES
            </div>

            <h1>
              Imágenes más ligeras.
              <br />
              <span>Control total en tu dispositivo.</span>
            </h1>

            <p className="hero-lead">
              PixelForge Studio reúne optimización inteligente, conversión a formatos modernos,
              redimensionado, edición visual y procesamiento por lotes en un espacio de trabajo
              rápido y privado. Todo ocurre dentro de tu navegador, sin subir tus archivos.
            </p>

            <div className="hero-cta-row">
              <Link to="/register" className="btn btn-primary btn-large">
                Crear cuenta gratis
                <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="btn btn-ghost btn-large">
                Iniciar sesión
              </Link>
            </div>

            <div className="hero-trust-row">
              <span>
                <Check size={15} /> Cero subidas a servidores
              </span>
              <span>
                <Check size={15} /> Sin marcas de agua
              </span>
              <span>
                <Check size={15} /> Descarga individual o ZIP
              </span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-glow" />
            <div className="preview-window">
              <div className="preview-topbar">
                <div className="preview-dots">
                  <i />
                  <i />
                  <i />
                </div>
                <span>PIXELFORGE STUDIO · WORKSPACE</span>
                <span style={{ color: 'var(--accent-emerald)' }}>● PRIVADO</span>
              </div>

              <div className="preview-body">
                <div className="preview-head">
                  <div>
                    <div className="eyebrow">LOTE DE CATÁLOGO</div>
                    <h3>Optimizador por lotes</h3>
                  </div>
                  <span className="pill sky">WEBP · 82%</span>
                </div>

                <div className="preview-drop">
                  <div className="preview-file-item">
                    <span className="stat-icon">
                      <FileImage size={16} />
                    </span>
                    <div>
                      <b>hero-campaign-4k.png</b>
                      <span>3.8 MB → 268 KB · 1920 × 1080</span>
                    </div>
                    <span className="pill emerald">−92.9%</span>
                  </div>

                  <div className="preview-file-item">
                    <span className="stat-icon violet">
                      <FileImage size={16} />
                    </span>
                    <div>
                      <b>product-studio-02.jpg</b>
                      <span>2.1 MB → 174 KB · 1600 × 1600</span>
                    </div>
                    <span className="pill emerald">−91.7%</span>
                  </div>
                </div>

                <div className="preview-metrics">
                  <div>
                    <div className="eyebrow">AHORRO ACUMULADO</div>
                    <strong>5.46 MB liberados</strong>
                  </div>
                  <div className="preview-saving">−92.5%</div>
                </div>
              </div>
            </div>

            <div className="float-chip one">
              <Zap size={15} color="var(--accent-amber)" />
              Web Workers sin bloqueos
            </div>
            <div className="float-chip two">
              <ShieldCheck size={15} color="var(--accent-emerald)" />
              Privacidad por arquitectura
            </div>
          </div>
        </section>

        {/* Anuncio administrado por PixelForge Admin */}
        {bannerAd && (
          <section className="landing-wrap">
            <div className="ad-banner-strip">
              <span className="pill sky">DESTACADO</span>
              {bannerAd.imageUrl && <img src={bannerAd.imageUrl} alt={bannerAd.title} />}
              <div className="ad-banner-copy">
                <b>{bannerAd.title}</b>
                <span>{bannerAd.description}</span>
              </div>
              {bannerAd.targetUrl && (
                <a
                  href={bannerAd.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  Más información
                  <ArrowRight size={14} />
                </a>
              )}
            </div>
          </section>
        )}

        {/* Qué problemas resuelve */}
        <section id="beneficios" className="landing-section alt">
          <div className="landing-wrap">
            <div className="section-heading">
              <div className="eyebrow">QUÉ RESUELVE PIXELFORGE STUDIO</div>
              <h2>
                Sitios más rápidos, menos peso y{' '}
                <span>cero riesgos de privacidad.</span>
              </h2>
              <p>
                Las imágenes sin optimizar ralentizan tiendas online, penalizan el SEO y consumen
                horas de trabajo manual. PixelForge elimina la fricción con un flujo profesional.
              </p>
            </div>

            <div className="benefits-grid">
              <article className="landing-card">
                <div className="landing-card-icon sky">
                  <Gauge size={20} />
                </div>
                <h3>Mejora Core Web Vitals y tiempos de carga</h3>
                <p>
                  Reduce entre un 60% y 90% el peso de tus fotografías manteniendo nitidez visual para
                  tiendas e-commerce, landings, blogs y catálogos digitales.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon emerald">
                  <CloudOff size={20} />
                </div>
                <h3>Sin colas de subida ni límites de ancho de banda</h3>
                <p>
                  Al ejecutarse en tu propio equipo, no pierdes tiempo esperando a que decenas de
                  megabytes suban y bajen de un servidor remoto.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon violet">
                  <FolderArchive size={20} />
                </div>
                <h3>Compresión masiva por lotes y carpetas</h3>
                <p>
                  Arrastra una carpeta entera de producto, aplica dimensiones máximas, formato y
                  renombrado en secuencia, y descarga todo en un solo archivo ZIP listo para publicar.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon amber">
                  <ShieldCheck size={20} />
                </div>
                <h3>Confidencialidad para material sensible</h3>
                <p>
                  Ideal para agencias, estudios creativos y empresas que trabajan con lanzamientos
                  confidenciales o documentos gráficos que no deben subir a terceros.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Suite de herramientas */}
        <section id="herramientas" className="landing-section">
          <div className="landing-wrap">
            <div className="section-heading">
              <div className="eyebrow">SUITE DE OPTIMIZACIÓN</div>
              <h2>
                Seis herramientas integradas en{' '}
                <span>un solo espacio de trabajo.</span>
              </h2>
              <p>
                Cada módulo está diseñado con controles precisos, vista previa comparativa y
                guardado de presets favoritos.
              </p>
            </div>

            <div className="tools-grid">
              <article className="landing-card">
                <div className="landing-card-icon sky">
                  <SlidersHorizontal size={20} />
                </div>
                <h3>Optimizador de imágenes</h3>
                <p>
                  Carga individual, múltiple o por carpetas, control de calidad, límites de tamaño,
                  comparador visual antes/después y exportación en ZIP.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon violet">
                  <RefreshCw size={20} />
                </div>
                <h3>Conversor de formatos</h3>
                <p>
                  Transforma lotes completos entre JPG, JPEG, PNG, WebP y AVIF (según soporte del
                  navegador) manteniendo consistencia visual.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon emerald">
                  <Scaling size={20} />
                </div>
                <h3>Redimensionador preciso</h3>
                <p>
                  Ajusta por píxeles exactos, porcentaje de escala o medidas preestablecidas para
                  redes sociales, OpenGraph, Full HD y tiendas online.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon amber">
                  <Gauge size={20} />
                </div>
                <h3>Compresor avanzado</h3>
                <p>
                  Perfiles calibrados para e-commerce, redes sociales, rendimiento web o archivo de
                  alta fidelidad con métricas de ahorro inmediatas.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon sky">
                  <Crop size={20} />
                </div>
                <h3>Editor de imágenes</h3>
                <p>
                  Recorta con proporciones guiadas, rota, invierte horizontal o verticalmente,
                  ajusta brillo, contraste o saturación y exporta al instante.
                </p>
              </article>

              <article className="landing-card">
                <div className="landing-card-icon violet">
                  <Layers size={20} />
                </div>
                <h3>Procesamiento por lotes</h3>
                <p>
                  Combina redimensionado, conversión, compresión y renombrado automático con barra
                  de progreso por archivo sin congelar tu navegador.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Formatos compatibles */}
        <section id="formatos" className="landing-section alt">
          <div className="landing-wrap">
            <div className="section-heading">
              <div className="eyebrow">FORMATOS COMPATIBLES</div>
              <h2>
                Compatibilidad moderna para{' '}
                <span>web, redes y catálogo.</span>
              </h2>
            </div>

            <div className="formats-row">
              <div className="format-card">
                <strong>WebP</strong>
                <span>Máximo equilibrio entre ligereza, nitidez y transparencia para web.</span>
              </div>
              <div className="format-card">
                <strong>AVIF</strong>
                <span>Compresión de última generación cuando el navegador lo soporta.</span>
              </div>
              <div className="format-card">
                <strong>JPEG</strong>
                <span>Compatibilidad universal para fotografía, correos y plataformas clásicas.</span>
              </div>
              <div className="format-card">
                <strong>JPG</strong>
                <span>Exportación optimizada ideal para catálogos y galerías editoriales.</span>
              </div>
              <div className="format-card">
                <strong>PNG</strong>
                <span>Fidelidad sin pérdida con canal alfa para logotipos e interfaces.</span>
              </div>
            </div>
          </div>
        </section>

        {/* Privacidad */}
        <section id="privacidad" className="landing-section">
          <div className="landing-wrap">
            <div className="privacy-banner">
              <div>
                <div className="eyebrow" style={{ color: '#8bd5ff' }}>
                  <LockKeyhole size={13} />
                  PRIVACIDAD POR ARQUITECTURA
                </div>
                <h2>Tus fotografías permanecen siempre en tu equipo.</h2>
                <p>
                  PixelForge Studio se carga desde la web como cualquier plataforma moderna, pero el
                  motor de imagen corre exclusivamente en tu dispositivo mediante Web Workers,
                  Canvas API e IndexedDB. No existe ninguna transmisión automática de imágenes hacia
                  servidores externos.
                </p>
              </div>
              <div className="privacy-zero-box">
                <strong>0 KB</strong>
                <span>
                  de imágenes enviadas a servidores externos. Todo se procesa y descarga localmente.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Ventajas del lote en 3 pasos */}
        <section className="landing-section alt">
          <div className="landing-wrap">
            <div className="section-heading">
              <div className="eyebrow">FLUJO POR LOTES</div>
              <h2>
                De carpeta pesada a entrega ligera{' '}
                <span>en tres pasos.</span>
              </h2>
            </div>

            <div className="steps-grid">
              <div className="step-card">
                <b>PASO 01</b>
                <h3>Selecciona archivos o carpetas</h3>
                <p>
                  Arrastra decenas de imágenes de una sola vez o selecciona una carpeta completa
                  desde tu computadora.
                </p>
              </div>
              <div className="step-card">
                <b>PASO 02</b>
                <h3>Elige perfil o ajusta parámetros</h3>
                <p>
                  Define formato, calidad, dimensiones máximas y prefijo de nombre, o reutiliza uno
                  de tus presets favoritos.
                </p>
              </div>
              <div className="step-card">
                <b>PASO 03</b>
                <h3>Inspecciona y descarga en ZIP</h3>
                <p>
                  Compara el antes y después con el visor interactivo, revisa el porcentaje de
                  ahorro y descarga todo en segundos.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="landing-section">
          <div className="landing-wrap">
            <div className="section-heading">
              <div className="eyebrow">PREGUNTAS FRECUENTES</div>
              <h2>
                Resolvemos tus dudas sobre{' '}
                <span>seguridad y funcionamiento.</span>
              </h2>
            </div>

            <div className="faq-list">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div className="faq-item" key={item.q}>
                    <button
                      type="button"
                      className="faq-trigger"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={18}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.18s',
                          flexShrink: 0,
                        }}
                      />
                    </button>
                    {isOpen && <div className="faq-answer">{item.a}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA Final */}
        <section className="landing-wrap">
          <div className="cta-box">
            <div>
              <div className="eyebrow" style={{ color: '#8bd5ff' }}>
                EMPIEZA HOY MISMO
              </div>
              <h2>Optimiza tu flujo visual sin comprometer tu privacidad.</h2>
              <p>Crea tu cuenta o inicia sesión para acceder al espacio de trabajo completo.</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/register" className="btn btn-light btn-large">
                Crear cuenta
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/login"
                className="btn btn-large"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
              >
                Iniciar sesión
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-inner">
          <Logo />
          <span>© 2026 PixelForge Studio. Procesamiento privado de imágenes en navegador.</span>
          <div style={{ display: 'flex', gap: 18 }}>
            <a href="#privacidad">Privacidad</a>
            <a href="#formatos">Formatos</a>
            <Link to="/login">Acceso usuarios</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
