import { useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageThumbnail } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { rotatePdfPages } from './service';
import { useApp } from '../../../../app/AppContext';

export function RotatePdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [thumbs, setThumbs] = useState<Array<{ page: number; src: string }>>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setThumbs([]);
    setRotations({});
    setError(null);
    setResult(null);
    if (!next[0]) return;

    setBusy(true);
    try {
      const pdfDoc = await loadPdfJsDocument(next[0]);
      const list: Array<{ page: number; src: string }> = [];
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        setProgress({
          percent: Math.round((p / pdfDoc.numPages) * 100),
          label: `Cargando página ${p} de ${pdfDoc.numPages}…`,
        });
        list.push({ page: p, src: await renderPdfPageThumbnail(pdfDoc, p, 160) });
      }
      await pdfDoc.destroy();
      setThumbs(list);
    } catch {
      setError('No se pudo cargar el documento PDF.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function rotateOne(page: number, delta: number) {
    setRotations((prev) => ({
      ...prev,
      [page]: ((prev[page] ?? 0) + delta + 360) % 360,
    }));
  }

  function rotateAll(delta: number) {
    setRotations((prev) => {
      const next: Record<number, number> = {};
      thumbs.forEach((t) => {
        next[t.page] = ((prev[t.page] ?? 0) + delta + 360) % 360;
      });
      return next;
    });
  }

  async function handleApply() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await rotatePdfPages(files[0], rotations, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-rotate',
        toolLabel: 'Rotar PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Rotación guardada en nuevo PDF.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al rotar PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Rotar PDF"
      description="Gira páginas individuales o todo el documento 90° a la izquierda o derecha con vista previa."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <section className="panel" style={{ marginBottom: 18 }}>
        <PdfDropzone
          files={files}
          onFilesChange={handleFileSelect}
          accept="application/pdf,.pdf"
          acceptLabel="Solo PDF (.pdf)"
          allowedExtensions={['.pdf']}
          disabled={busy}
          onValidationError={setError}
        />
      </section>

      {thumbs.length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Orientación por página ({thumbs.length})</h2>
              <p>Gira todas juntas o ajusta cada página de forma independiente.</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotateAll(-90)}>
                <RotateCcw size={14} /> Todas −90°
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => rotateAll(90)}>
                <RotateCw size={14} /> Todas +90°
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={handleApply}>
                Guardar PDF rotado
              </button>
            </div>
          </div>

          <div className="pdf-thumb-grid">
            {thumbs.map((t) => {
              const deg = rotations[t.page] ?? 0;
              return (
                <div className="pdf-thumb-card" key={t.page} style={{ cursor: 'default' }}>
                  <div className="pdf-thumb-img-wrap">
                    <img src={t.src} alt={`Página ${t.page}`} style={{ transform: `rotate(${deg}deg)` }} />
                  </div>
                  <div className="pdf-thumb-footer">
                    <span>
                      Pág. {t.page} {deg > 0 ? `(${deg}°)` : ''}
                    </span>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        type="button"
                        className="icon-button"
                        style={{ padding: 3 }}
                        onClick={() => rotateOne(t.page, -90)}
                        title="Rotar izquierda"
                      >
                        <RotateCcw size={13} />
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        style={{ padding: 3 }}
                        onClick={() => rotateOne(t.page, 90)}
                        title="Rotar derecha"
                      >
                        <RotateCw size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </PdfToolShell>
  );
}
