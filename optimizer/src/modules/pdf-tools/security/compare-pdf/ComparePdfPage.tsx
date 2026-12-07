import { useState } from 'react';
import { FileDiff } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { comparePdfDocuments, type PageComparison } from './service';
import { useApp } from '../../../../app/AppContext';

export function ComparePdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [fileA, setFileA] = useState<File[]>([]);
  const [fileB, setFileB] = useState<File[]>([]);
  const [comparisons, setComparisons] = useState<PageComparison[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleCompare() {
    if (!fileA[0] || !fileB[0]) return;
    setError(null);
    setResult(null);
    setComparisons([]);
    setBusy(true);
    try {
      const { comparisons: list, report } = await comparePdfDocuments(fileA[0], fileB[0], setProgress);
      setComparisons(list);
      setResult(report);
      await recordPdfProcessRun({
        tool: 'pdf-compare',
        toolLabel: 'Comparar PDF',
        originalNames: [fileA[0].name, fileB[0].name],
        totalOriginalSize: fileA[0].size + fileB[0].size,
        outputName: report.filename,
        outputBlob: report.blob,
        format: report.format,
        pageCount: report.pageCount,
      });
      notify('Comparación visual y de texto finalizada.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al comparar documentos.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="SEGURIDAD PDF"
      title="Comparar PDF"
      description="Detecta cambios visuales píxel a píxel y líneas añadidas o eliminadas entre dos versiones de un PDF."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <div className="split-workspace" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Documento original (A)</h2>
              <p>Versión base para comparar.</p>
            </div>
          </div>
          <PdfDropzone
            files={fileA}
            onFilesChange={setFileA}
            accept="application/pdf,.pdf"
            acceptLabel="PDF A"
            allowedExtensions={['.pdf']}
            disabled={busy}
            title="Arrastra el PDF original (A)"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Documento modificado (B)</h2>
              <p>Nueva versión a verificar.</p>
            </div>
          </div>
          <PdfDropzone
            files={fileB}
            onFilesChange={setFileB}
            accept="application/pdf,.pdf"
            acceptLabel="PDF B"
            allowedExtensions={['.pdf']}
            disabled={busy}
            title="Arrastra el PDF modificado (B)"
            onValidationError={setError}
          />
        </section>
      </div>

      <div style={{ marginTop: 16 }}>
        <button
          type="button"
          className="btn btn-primary btn-large"
          disabled={!fileA[0] || !fileB[0] || busy}
          onClick={handleCompare}
        >
          <FileDiff size={16} />
          {busy ? 'Comparando documentos…' : 'Comparar documentos'}
        </button>
      </div>

      {comparisons.map((c) => (
        <section className="panel" key={c.pageNumber} style={{ marginTop: 18 }}>
          <div className="panel-heading">
            <div>
              <h2>Página {c.pageNumber}</h2>
              <p>
                Diferencia visual detectada: <b>{c.changedPixelPercent}%</b> de píxeles modificados (en rojo).
              </p>
            </div>
            <span className={`pill ${c.changedPixelPercent > 0.1 ? 'amber' : 'emerald'}`}>
              {c.changedPixelPercent > 0.1 ? 'Con diferencias' : 'Visualmente idéntica'}
            </span>
          </div>

          <div className="pdf-diff-grid">
            <div>
              <span className="pill" style={{ marginBottom: 8 }}>Original (A)</span>
              {c.leftUrl ? (
                <img src={c.leftUrl} alt={`A pág ${c.pageNumber}`} style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border-subtle)' }} />
              ) : (
                <div className="empty-state">Sin página en A</div>
              )}
            </div>
            <div>
              <span className="pill sky" style={{ marginBottom: 8 }}>Modificado (B)</span>
              {c.rightUrl ? (
                <img src={c.rightUrl} alt={`B pág ${c.pageNumber}`} style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border-subtle)' }} />
              ) : (
                <div className="empty-state">Sin página en B</div>
              )}
            </div>
            <div>
              <span className="pill danger" style={{ marginBottom: 8 }}>Mapa de diferencias</span>
              <img src={c.diffUrl} alt={`Diff pág ${c.pageNumber}`} style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border-subtle)' }} />
            </div>
          </div>

          {(c.removedLines.length > 0 || c.addedLines.length > 0) && (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              <b>Diferencias de texto detectadas:</b>
              {c.removedLines.slice(0, 12).map((l, idx) => (
                <div className="pdf-diff-line-del" key={`r-${idx}`}>− {l}</div>
              ))}
              {c.addedLines.slice(0, 12).map((l, idx) => (
                <div className="pdf-diff-line-add" key={`a-${idx}`}>+ {l}</div>
              ))}
            </div>
          )}
        </section>
      ))}
    </PdfToolShell>
  );
}
