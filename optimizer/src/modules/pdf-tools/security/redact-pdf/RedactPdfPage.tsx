import React, { useRef, useState } from 'react';
import { EyeOff, Trash2 } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageToCanvas } from '../../shared/pdfCore';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { applyTruePdfRedaction, type RedactionBox } from './service';
import { useApp } from '../../../../app/AppContext';

export function RedactPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState('');
  const [boxes, setBoxes] = useState<RedactionBox[]>([]);
  const [draftBox, setDraftBox] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [stripMetadata, setStripMetadata] = useState(true);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function renderPage(file: File, pageNum: number) {
    const pdfDoc = await loadPdfJsDocument(file);
    setNumPages(pdfDoc.numPages);
    const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, 1.4);
    setPreviewUrl(canvas.toDataURL('image/jpeg', 0.9));
    await pdfDoc.destroy();
  }

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setBoxes([]);
    setActivePage(1);
    setPreviewUrl('');
    setError(null);
    setResult(null);
    if (!next[0]) return;
    try {
      await renderPage(next[0], 1);
    } catch {
      setError('No se pudo cargar la vista previa del PDF.');
    }
  }

  function toPct(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = toPct(e);
    setDraftBox({ x0: x, y0: y, x1: x, y1: y });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draftBox) return;
    const { x, y } = toPct(e);
    setDraftBox((prev) => (prev ? { ...prev, x1: x, y1: y } : null));
  }

  function handlePointerUp() {
    if (!draftBox) return;
    const xPct = Math.min(draftBox.x0, draftBox.x1);
    const yPct = Math.min(draftBox.y0, draftBox.y1);
    const wPct = Math.abs(draftBox.x1 - draftBox.x0);
    const hPct = Math.abs(draftBox.y1 - draftBox.y0);
    setDraftBox(null);
    if (wPct < 1.2 || hPct < 1.2) return;
    setBoxes((prev) => [
      ...prev,
      { id: crypto.randomUUID(), page: activePage, xPct, yPct, wPct, hPct },
    ]);
  }

  async function handleRedact() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await applyTruePdfRedaction(
        files[0],
        boxes,
        stripMetadata,
        setProgress,
        cancelRef.current
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-redact',
        toolLabel: 'Censurar PDF (Redacción real)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Censura permanente aplicada correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al censurar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="SEGURIDAD PDF"
      title="Censurar PDF"
      description="Redacción irreversible: arrastra sobre los datos confidenciales para destruir permanentemente el contenido subyacente."
      limitationNote="A diferencia de una simple caja negra superpuesta, las páginas con áreas censuradas se rasterizan a alta resolución quemando los píxeles en negro puro y reconstruyendo la página sin capa de texto oculta. Las páginas no censuradas conservan su texto intacto."
      busy={busy}
      progress={progress}
      onCancel={() => {
        cancelRef.current.cancelled = true;
      }}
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
                  onClick={() => {
                    const next = activePage - 1;
                    setActivePage(next);
                    void renderPage(files[0], next);
                  }}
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
                  onClick={() => {
                    const next = activePage + 1;
                    setActivePage(next);
                    void renderPage(files[0], next);
                  }}
                >
                  Siguiente
                </button>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Mantén presionado y arrastra sobre cualquier zona para marcar una censura permanente
              </span>
              <div
                className="pdf-interactive-frame"
                style={{ maxWidth: 440, cursor: 'crosshair', touchAction: 'none' }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
              >
                <img src={previewUrl} alt={`Página ${activePage}`} draggable={false} />
                {boxes
                  .filter((b) => b.page === activePage)
                  .map((b) => (
                    <div
                      key={b.id}
                      className="pdf-redact-box"
                      style={{
                        left: `${b.xPct}%`,
                        top: `${b.yPct}%`,
                        width: `${b.wPct}%`,
                        height: `${b.hPct}%`,
                      }}
                      title="Clic para eliminar esta zona antes de exportar"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setBoxes((prev) => prev.filter((x) => x.id !== b.id));
                      }}
                    />
                  ))}
                {draftBox && (
                  <div
                    className="pdf-redact-box"
                    style={{
                      left: `${Math.min(draftBox.x0, draftBox.x1)}%`,
                      top: `${Math.min(draftBox.y0, draftBox.y1)}%`,
                      width: `${Math.abs(draftBox.x1 - draftBox.x0)}%`,
                      height: `${Math.abs(draftBox.y1 - draftBox.y0)}%`,
                      opacity: 0.65,
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Áreas marcadas ({boxes.length})</h2>
              <p>Haz clic sobre una caja negra o en el icono de papelera para quitarla antes de aplicar.</p>
            </div>
          </div>

          {boxes.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>
              Aún no has marcado ninguna zona de censura. Arrastra el ratón sobre la vista previa.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14, maxHeight: 220, overflow: 'auto' }}>
              {boxes.map((b, i) => (
                <div className="pdf-file-row" key={b.id}>
                  <span style={{ flex: 1, fontSize: 12 }}>
                    Zona #{i + 1} · Página <b>{b.page}</b> ({Math.round(b.wPct)}% × {Math.round(b.hPct)}%)
                  </span>
                  <button
                    type="button"
                    className="icon-button danger"
                    onClick={() => setBoxes((prev) => prev.filter((x) => x.id !== b.id))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Eliminar metadatos del documento</b>
              <span>Limpia autor, título, palabras clave y productor para evitar fugas ocultas.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={stripMetadata}
                onChange={(e) => setStripMetadata(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          <button
            type="button"
            className="btn btn-danger btn-full btn-large"
            disabled={files.length === 0 || boxes.length === 0 || busy}
            onClick={handleRedact}
          >
            <EyeOff size={16} />
            {busy ? 'Aplicando censura destructiva…' : `Aplicar censura permanente (${boxes.length})`}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
