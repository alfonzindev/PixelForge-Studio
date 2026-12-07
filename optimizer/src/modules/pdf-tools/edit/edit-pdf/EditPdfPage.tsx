import React, { useState } from 'react';
import { Edit3, Highlighter, ImagePlus, Plus, Trash2, Type } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageToCanvas } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { applyPdfEdits, type PdfOverlayItem } from './service';
import { useApp } from '../../../../app/AppContext';

export function EditPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState('');
  const [overlays, setOverlays] = useState<PdfOverlayItem[]>([]);

  const [toolKind, setToolKind] = useState<'text' | 'highlight' | 'image'>('text');
  const [textValue, setTextValue] = useState('Aprobado · Revisión final');
  const [fontSize, setFontSize] = useState(14);
  const [colorHex, setColorHex] = useState('#17243a');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function renderPagePreview(file: File, pageNum: number) {
    const pdfDoc = await loadPdfJsDocument(file);
    setNumPages(pdfDoc.numPages);
    const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, 1.35);
    setPreviewUrl(canvas.toDataURL('image/jpeg', 0.88));
    await pdfDoc.destroy();
  }

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setOverlays([]);
    setActivePage(1);
    setPreviewUrl('');
    setError(null);
    setResult(null);
    if (!next[0]) return;
    try {
      await renderPagePreview(next[0], 1);
    } catch {
      setError('No se pudo cargar la vista previa del PDF.');
    }
  }

  async function changePage(nextPage: number) {
    if (!files[0] || nextPage < 1 || nextPage > numPages) return;
    setActivePage(nextPage);
    await renderPagePreview(files[0], nextPage);
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLDivElement>) {
    if (toolKind === 'image') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));

    if (toolKind === 'text') {
      if (!textValue.trim()) return;
      setOverlays((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          kind: 'text',
          page: activePage,
          xPct,
          yPct,
          text: textValue.trim(),
          fontSize,
          colorHex,
          label: `Texto: "${textValue.trim().slice(0, 22)}" (pág. ${activePage})`,
        },
      ]);
    } else if (toolKind === 'highlight') {
      setOverlays((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          kind: 'highlight',
          page: activePage,
          xPct,
          yPct,
          widthPct: 28,
          heightPct: 4,
          label: `Resaltado amarillo (pág. ${activePage})`,
        },
      ]);
    }
  }

  async function handleInsertImage(e: React.ChangeEvent<HTMLInputElement>) {
    const imgFile = e.target.files?.[0];
    if (!imgFile) return;
    const bytes = new Uint8Array(await imgFile.arrayBuffer());
    const imageKind = imgFile.name.toLowerCase().endsWith('.png') ? 'png' : 'jpg';
    setOverlays((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        kind: 'image',
        page: activePage,
        xPct: 12,
        yPct: 12,
        widthPct: 26,
        imageBytes: bytes,
        imageKind,
        label: `Imagen: ${imgFile.name} (pág. ${activePage})`,
      },
    ]);
    e.target.value = '';
    notify('Imagen insertada en la página actual.', 'info');
  }

  async function handleSave() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await applyPdfEdits(
        files[0],
        overlays,
        { title: metaTitle, author: metaAuthor },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-edit',
        toolLabel: 'Editar PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF editado y guardado.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar ediciones del PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Editar PDF"
      description="Añade anotaciones de texto, resaltados, imágenes y actualiza metadatos haciendo clic sobre cada página."
      limitationNote="Permite añadir capas de texto, resaltados, imágenes y editar metadatos sin alterar la integridad del PDF. No reemplaza texto vectorial preexistente dentro de streams codificados de fuentes incrustadas."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <div className="split-workspace">
        <section className="panel">
          <PdfDropzone
            files={files}
            onFilesChange={handleFileSelect}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />

          {previewUrl && (
            <div className="pdf-canvas-stage" style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={activePage <= 1}
                  onClick={() => changePage(activePage - 1)}
                >
                  Anterior
                </button>
                <span style={{ fontSize: 12, fontWeight: 700 }}>
                  Página {activePage} de {numPages}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={activePage >= numPages}
                  onClick={() => changePage(activePage + 1)}
                >
                  Siguiente
                </button>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Haz clic en la página para colocar texto o resaltado en esa posición exacta
              </span>
              <div
                className="pdf-interactive-frame"
                style={{ maxWidth: 440, cursor: toolKind === 'image' ? 'default' : 'crosshair' }}
                onClick={handleCanvasClick}
              >
                <img src={previewUrl} alt={`Página ${activePage}`} />
                {overlays
                  .filter((o) => o.page === activePage)
                  .map((o) => (
                    <div
                      key={o.id}
                      style={{
                        position: 'absolute',
                        left: `${o.xPct}%`,
                        top: `${o.yPct}%`,
                        width: o.kind === 'highlight' ? `${o.widthPct}%` : undefined,
                        height: o.kind === 'highlight' ? `${o.heightPct}%` : undefined,
                        background: o.kind === 'highlight' ? 'rgba(255, 235, 59, 0.45)' : 'rgba(255,255,255,0.75)',
                        color: o.colorHex || '#17243a',
                        fontSize: Math.max(10, (o.fontSize ?? 14) * 0.72),
                        fontWeight: 700,
                        padding: o.kind === 'text' ? '2px 4px' : 0,
                        border: '1px dashed #4e83bb',
                        lineHeight: 1.2,
                        pointerEvents: 'none',
                      }}
                    >
                      {o.kind === 'text' ? o.text : o.kind === 'image' ? '[Imagen]' : ''}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${toolKind === 'text' ? 'active' : ''}`}
              onClick={() => setToolKind('text')}
            >
              <Type size={13} /> Texto
            </button>
            <button
              type="button"
              className={`tab-btn ${toolKind === 'highlight' ? 'active' : ''}`}
              onClick={() => setToolKind('highlight')}
            >
              <Highlighter size={13} /> Resaltar
            </button>
            <button
              type="button"
              className={`tab-btn ${toolKind === 'image' ? 'active' : ''}`}
              onClick={() => setToolKind('image')}
            >
              <ImagePlus size={13} /> Imagen
            </button>
          </div>

          {toolKind === 'text' && (
            <>
              <div className="field">
                <label htmlFor="ed-txt">Texto a insertar al hacer clic</label>
                <input
                  id="ed-txt"
                  className="input"
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                />
              </div>
              <div className="field-row-2">
                <div className="field">
                  <label htmlFor="ed-sz">Tamaño (pt)</label>
                  <input
                    id="ed-sz"
                    className="input"
                    type="number"
                    min={8}
                    max={48}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="ed-col">Color</label>
                  <input
                    id="ed-col"
                    className="input"
                    type="color"
                    style={{ padding: 4 }}
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {toolKind === 'image' && (
            <div className="field">
              <label htmlFor="ed-img-file">Insertar imagen PNG/JPG en la página {activePage}</label>
              <input
                id="ed-img-file"
                className="input"
                style={{ paddingTop: 7 }}
                type="file"
                accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                onChange={handleInsertImage}
                disabled={files.length === 0}
              />
            </div>
          )}

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="ed-mtitle">Metadato: Título</label>
              <input
                id="ed-mtitle"
                className="input"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Opcional"
              />
            </div>
            <div className="field">
              <label htmlFor="ed-mauthor">Metadato: Autor</label>
              <input
                id="ed-mauthor"
                className="input"
                value={metaAuthor}
                onChange={(e) => setMetaAuthor(e.target.value)}
                placeholder="Opcional"
              />
            </div>
          </div>

          {overlays.length > 0 && (
            <div style={{ marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <b style={{ fontSize: 12 }}>Elementos añadidos ({overlays.length})</b>
              {overlays.map((o) => (
                <div className="pdf-file-row" key={o.id}>
                  <Plus size={14} color="var(--accent-sky)" />
                  <span style={{ flex: 1, fontSize: 12 }}>{o.label}</span>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => setOverlays((prev) => prev.filter((x) => x.id !== o.id))}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleSave}
          >
            <Edit3 size={16} />
            {busy ? 'Guardando PDF…' : 'Exportar PDF editado'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
