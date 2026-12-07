import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Brain,
  Code2,
  Crop,
  Droplets,
  Edit3,
  EyeOff,
  FileArchive,
  FileCheck2,
  FileCode2,
  FileDiff,
  FileImage,
  FileOutput,
  FilePenLine,
  FileSpreadsheet,
  FileText,
  Files,
  FormInput,
  Gauge,
  Hash,
  KeyRound,
  Languages,
  Layers,
  Lock,
  Presentation,
  RotateCw,
  ScanText,
  Scissors,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Wrench,
} from 'lucide-react';
import { PDF_CATEGORIES, PDF_TOOLS_REGISTRY } from './registry';
import type { PdfCategoryId, PdfToolDescriptor } from './shared/types';

function renderToolIcon(slug: string) {
  switch (slug) {
    case 'merge':
      return <Layers size={18} />;
    case 'split':
      return <Scissors size={18} />;
    case 'extract':
      return <FileOutput size={18} />;
    case 'remove':
      return <Trash2 size={18} />;
    case 'reorder':
      return <Files size={18} />;
    case 'compress':
      return <Gauge size={18} />;
    case 'repair':
      return <Wrench size={18} />;
    case 'ocr':
      return <ScanText size={18} />;
    case 'images-to-pdf':
    case 'pdf-to-jpg':
      return <FileImage size={18} />;
    case 'word-to-pdf':
    case 'pdf-to-word':
      return <FileText size={18} />;
    case 'excel-to-pdf':
    case 'pdf-to-excel':
      return <FileSpreadsheet size={18} />;
    case 'powerpoint-to-pdf':
    case 'pdf-to-powerpoint':
      return <Presentation size={18} />;
    case 'html-to-pdf':
      return <Code2 size={18} />;
    case 'pdf-to-pdfa':
      return <FileArchive size={18} />;
    case 'pdf-to-markdown':
      return <FileCode2 size={18} />;
    case 'rotate':
      return <RotateCw size={18} />;
    case 'page-numbers':
      return <Hash size={18} />;
    case 'watermark':
      return <Droplets size={18} />;
    case 'crop':
      return <Crop size={18} />;
    case 'edit':
      return <Edit3 size={18} />;
    case 'forms':
      return <FormInput size={18} />;
    case 'protect':
      return <Lock size={18} />;
    case 'unlock':
      return <Unlock size={18} />;
    case 'sign':
      return <FilePenLine size={18} />;
    case 'redact':
      return <EyeOff size={18} />;
    case 'compare':
      return <FileDiff size={18} />;
    case 'summarize':
      return <Brain size={18} />;
    case 'translate':
      return <Languages size={18} />;
    default:
      return <FileCheck2 size={18} />;
  }
}

export function PdfToolsHubPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | PdfCategoryId>('all');
  const navigate = useNavigate();

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PDF_TOOLS_REGISTRY.filter((tool) => {
      if (activeCategory !== 'all' && tool.category !== activeCategory) return false;
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.shortDescription.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, activeCategory]);

  const grouped = useMemo(() => {
    return PDF_CATEGORIES.map((cat) => ({
      category: cat,
      tools: filteredTools.filter((t) => t.category === cat.id),
    })).filter((g) => g.tools.length > 0);
  }, [filteredTools]);

  function getAccentClass(cat: PdfCategoryId): string {
    const meta = PDF_CATEGORIES.find((c) => c.id === cat);
    if (!meta) return '';
    if (meta.accent === 'danger') return '';
    return meta.accent;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">
            <Sparkles size={13} />
            SUITE DOCUMENTAL · {PDF_TOOLS_REGISTRY.length} HERRAMIENTAS
          </div>
          <h1>PDF Tools</h1>
          <p>
            Organiza, optimiza, convierte, edita, protege y analiza documentos PDF directamente en
            tu navegador, sin subir archivos a ningún servidor.
          </p>
        </div>
        <span className="privacy-badge">
          <ShieldCheck size={15} />
          100% en tu dispositivo · Cero subidas
        </span>
      </div>

      <div className="pdf-hub-controls">
        <div className="pdf-search-bar">
          <Search size={18} color="var(--text-muted)" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar herramienta PDF (ej. unir, OCR, censurar, Word, Excel, firmar, contraseña…)"
            aria-label="Buscar herramienta PDF"
          />
          {query && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQuery('')}>
              Limpiar
            </button>
          )}
        </div>

        <div className="pdf-category-pills" role="tablist" aria-label="Categorías PDF">
          <button
            type="button"
            className={`pdf-cat-pill ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            Todas ({PDF_TOOLS_REGISTRY.length})
          </button>
          {PDF_CATEGORIES.map((cat) => {
            const count = PDF_TOOLS_REGISTRY.filter((t) => t.category === cat.id).length;
            return (
              <button
                type="button"
                key={cat.id}
                className={`pdf-cat-pill ${activeCategory === cat.id ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {grouped.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <div className="empty-state-icon">
              <KeyRound size={22} />
            </div>
            <b>No encontramos herramientas para "{query}"</b>
            <span>Prueba con términos como unir, dividir, OCR, Word, Excel, firmar o censurar.</span>
          </div>
        </section>
      ) : (
        grouped.map(({ category, tools }) => (
          <section className="pdf-category-section" key={category.id}>
            <div className="pdf-category-header">
              <div>
                <h2>{category.label}</h2>
                <p>{category.description}</p>
              </div>
              <span className={`pill ${category.accent === 'danger' ? 'danger' : category.accent}`}>
                {tools.length} herramienta{tools.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="pdf-tools-grid">
              {tools.map((tool: PdfToolDescriptor) => (
                <button
                  type="button"
                  key={tool.id}
                  className="pdf-tool-card"
                  onClick={() => navigate(tool.route)}
                >
                  <div className="pdf-tool-card-top">
                    <span
                      className={`stat-icon ${getAccentClass(tool.category)}`}
                      style={
                        category.accent === 'danger'
                          ? { background: 'var(--accent-danger-soft)', color: 'var(--accent-danger)' }
                          : undefined
                      }
                    >
                      {renderToolIcon(tool.slug)}
                    </span>
                    {tool.badge && <span className="pill">{tool.badge}</span>}
                  </div>
                  <div>
                    <h3>{tool.title}</h3>
                    <p style={{ marginTop: 4 }}>{tool.shortDescription}</p>
                  </div>
                  <div className="pdf-tool-card-foot">
                    <span>Abrir herramienta</span>
                    <ArrowRight size={14} />
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
