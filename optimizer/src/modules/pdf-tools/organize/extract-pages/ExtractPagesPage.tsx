import { useState } from 'react';
import { Check, FileOutput } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, parsePageRanges, renderPdfPageThumbnail } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { extractPdfPages } from './service';
import { useApp } from '../../../../app/AppContext';

export function ExtractPagesPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [thumbs, setThumbs] = useState<Array<{ page: number; src: string }>>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [rangeInput, setRangeInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setThumbs([]);
    setSelected([]);
    setRangeInput('');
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
          label: `Renderizando miniatura ${p} de ${pdfDoc.numPages}…`,
        });
        const src = await renderPdfPageThumbnail(pdfDoc, p, 160);
        list.push({ page: p, src });
      }
      await pdfDoc.destroy();
      setThumbs(list);
      setSelected([1]);
      setRangeInput('1');
    } catch {
      setError('No se pudieron cargar las vistas previas del PDF.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function togglePage(page: number) {
    setSelected((prev) => {
      const next = prev.includes(page) ? prev.filter((p) => p !== page) : [...prev, page].sort((a, b) => a - b);
      setRangeInput(next.join(', '));
      return next;
    });
  }

  function applyRange() {
    try {
      setError(null);
      const parsed = parsePageRanges(rangeInput, thumbs.length);
      setSelected(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rango inválido.');
    }
  }

  async function handleExtract() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await extractPdfPages(files[0], selected, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-extract',
        toolLabel: 'Extraer páginas',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Páginas extraídas en un nuevo PDF.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al extraer páginas.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="ORGANIZAR PDF"
      title="Extraer páginas"
      description="Haz clic en las miniaturas o escribe un rango para extraer exactamente las páginas que necesitas."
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
              <h2>Selecciona las páginas a conservar ({selected.length} de {thumbs.length})</h2>
              <p>Haz clic en cada página o ingresa rangos como "1-3, 5".</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ width: 170, height: 34 }}
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="Ej. 1-3, 5"
              />
              <button type="button" className="btn btn-ghost btn-sm" onClick={applyRange}>
                Aplicar rango
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={selected.length === 0 || busy}
                onClick={handleExtract}
              >
                <FileOutput size={14} /> Extraer ({selected.length})
              </button>
            </div>
          </div>

          <div className="pdf-thumb-grid">
            {thumbs.map((t) => {
              const isSelected = selected.includes(t.page);
              return (
                <button
                  type="button"
                  key={t.page}
                  className={`pdf-thumb-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => togglePage(t.page)}
                >
                  <div className="pdf-thumb-img-wrap">
                    <img src={t.src} alt={`Página ${t.page}`} />
                  </div>
                  <div className="pdf-thumb-footer">
                    <span>Página {t.page}</span>
                    {isSelected && <Check size={14} color="var(--accent-sky)" />}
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
