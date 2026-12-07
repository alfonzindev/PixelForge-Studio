import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpDown, Files } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageThumbnail } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { reorderPdfPages } from './service';
import { useApp } from '../../../../app/AppContext';

export function ReorderPagesPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<Array<{ originalPage: number; src: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setPages([]);
    setError(null);
    setResult(null);
    if (!next[0]) return;

    setBusy(true);
    try {
      const pdfDoc = await loadPdfJsDocument(next[0]);
      const list: Array<{ originalPage: number; src: string }> = [];
      for (let p = 1; p <= pdfDoc.numPages; p++) {
        setProgress({
          percent: Math.round((p / pdfDoc.numPages) * 100),
          label: `Renderizando página ${p} de ${pdfDoc.numPages}…`,
        });
        list.push({ originalPage: p, src: await renderPdfPageThumbnail(pdfDoc, p, 160) });
      }
      await pdfDoc.destroy();
      setPages(list);
    } catch {
      setError('No se pudo cargar el documento PDF.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function move(idx: number, delta: -1 | 1) {
    const target = idx + delta;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function reverseAll() {
    setPages((prev) => [...prev].reverse());
  }

  async function handleSave() {
    if (!files[0] || pages.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const res = await reorderPdfPages(
        files[0],
        pages.map((p) => p.originalPage),
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-reorder',
        toolLabel: 'Ordenar páginas',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Nuevo orden de páginas guardado.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al reordenar páginas.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="ORGANIZAR PDF"
      title="Ordenar páginas"
      description="Mueve las páginas hacia delante o atrás o invierte el orden completo con vista previa."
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

      {pages.length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Secuencia de páginas ({pages.length})</h2>
              <p>Usa las flechas en cada miniatura para cambiar su posición.</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={reverseAll}>
                <ArrowUpDown size={14} /> Invertir orden
              </button>
              <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={handleSave}>
                <Files size={14} /> Guardar nuevo orden
              </button>
            </div>
          </div>

          <div className="pdf-thumb-grid">
            {pages.map((p, idx) => (
              <div key={`${p.originalPage}-${idx}`} className="pdf-thumb-card" style={{ cursor: 'default' }}>
                <div className="pdf-thumb-img-wrap">
                  <img src={p.src} alt={`Original ${p.originalPage}`} />
                </div>
                <div className="pdf-thumb-footer">
                  <span>
                    #{idx + 1} (orig. {p.originalPage})
                  </span>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button
                      type="button"
                      className="icon-button"
                      style={{ padding: 3 }}
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      title="Mover a la izquierda"
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      style={{ padding: 3 }}
                      disabled={idx === pages.length - 1}
                      onClick={() => move(idx, 1)}
                      title="Mover a la derecha"
                    >
                      <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </PdfToolShell>
  );
}
