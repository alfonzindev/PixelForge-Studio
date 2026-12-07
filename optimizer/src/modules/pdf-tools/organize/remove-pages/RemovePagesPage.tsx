import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageThumbnail } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { removePdfPages } from './service';
import { useApp } from '../../../../app/AppContext';

export function RemovePagesPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [thumbs, setThumbs] = useState<Array<{ page: number; src: string }>>([]);
  const [toRemove, setToRemove] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setThumbs([]);
    setToRemove([]);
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

  function toggleRemove(page: number) {
    setToRemove((prev) =>
      prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page].sort((a, b) => a - b)
    );
  }

  async function handleRemove() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await removePdfPages(files[0], toRemove, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-remove',
        toolLabel: 'Eliminar páginas',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Páginas eliminadas correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar páginas.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="ORGANIZAR PDF"
      title="Eliminar páginas"
      description="Haz clic en las páginas que deseas descartar y descarga el documento limpio."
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
              <h2>Marca las páginas a eliminar ({toRemove.length} marcadas)</h2>
              <p>Quedarán {thumbs.length - toRemove.length} página(s) en el resultado.</p>
            </div>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={toRemove.length === 0 || toRemove.length >= thumbs.length || busy}
              onClick={handleRemove}
            >
              <Trash2 size={14} /> Eliminar ({toRemove.length})
            </button>
          </div>

          <div className="pdf-thumb-grid">
            {thumbs.map((t) => {
              const marked = toRemove.includes(t.page);
              return (
                <button
                  type="button"
                  key={t.page}
                  className={`pdf-thumb-card ${marked ? 'removed' : ''}`}
                  onClick={() => toggleRemove(t.page)}
                >
                  <div className="pdf-thumb-img-wrap">
                    <img src={t.src} alt={`Página ${t.page}`} />
                  </div>
                  <div className="pdf-thumb-footer">
                    <span>Página {t.page}</span>
                    {marked && <span style={{ color: 'var(--accent-danger)' }}>Eliminar</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </PdfToolShell>
  );
}
