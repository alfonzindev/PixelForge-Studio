import { useRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import { PDFDocument } from '@cantoo/pdf-lib';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { splitPdfFile, type SplitMode } from './service';
import { useApp } from '../../../../app/AppContext';

export function SplitPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('every-n');
  const [chunkSize, setChunkSize] = useState(2);
  const [rangesText, setRangesText] = useState('1-2; 3-4');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setError(null);
    setResult(null);
    if (next[0]) {
      try {
        const doc = await PDFDocument.load(new Uint8Array(await next[0].arrayBuffer()));
        const total = doc.getPageCount();
        setPageCount(total);
        if (total >= 2) {
          const mid = Math.ceil(total / 2);
          setRangesText(`1-${mid}; ${mid + 1}-${total}`);
        } else {
          setRangesText('1');
        }
      } catch {
        setError('No se pudo leer el PDF. Verifica que no esté protegido con contraseña.');
      }
    } else {
      setPageCount(0);
    }
  }

  async function handleSplit() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await splitPdfFile(
        files[0],
        { mode, rangesText, chunkSize },
        setProgress,
        cancelRef.current
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-split',
        toolLabel: 'Dividir PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF dividido correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al dividir el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="ORGANIZAR PDF"
      title="Dividir PDF"
      description="Divide un PDF en varios documentos por rangos personalizados, bloques fijos o páginas sueltas."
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
          <div className="panel-heading">
            <div>
              <h2>Archivo PDF a dividir</h2>
              <p>{pageCount > 0 ? `Detectadas ${pageCount} página(s).` : 'Selecciona un documento PDF.'}</p>
            </div>
            <span className="step-pill">01</span>
          </div>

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

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Estrategia de división</h2>
              <p>Si resultan 2 o más archivos, se empaquetan automáticamente en un ZIP.</p>
            </div>
            <span className="step-pill">02</span>
          </div>

          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${mode === 'every-n' ? 'active' : ''}`}
              onClick={() => setMode('every-n')}
            >
              Cada N pág.
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'ranges' ? 'active' : ''}`}
              onClick={() => setMode('ranges')}
            >
              Rangos
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'all-single' ? 'active' : ''}`}
              onClick={() => setMode('all-single')}
            >
              1 por pág.
            </button>
          </div>

          {mode === 'every-n' && (
            <div className="field">
              <label htmlFor="split-n">Páginas por cada archivo resultante</label>
              <input
                id="split-n"
                className="input"
                type="number"
                min={1}
                max={Math.max(1, pageCount)}
                value={chunkSize}
                onChange={(e) => setChunkSize(Math.max(1, Number(e.target.value)))}
              />
            </div>
          )}

          {mode === 'ranges' && (
            <div className="field">
              <label htmlFor="split-ranges">
                Rangos separados por punto y coma (;) — cada grupo genera un PDF
              </label>
              <textarea
                id="split-ranges"
                className="textarea"
                value={rangesText}
                onChange={(e) => setRangesText(e.target.value)}
                placeholder="Ej. 1-3; 4-6; 7,9"
              />
            </div>
          )}

          {mode === 'all-single' && (
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Cada página se exportará como un PDF individual empaquetado en un archivo ZIP.
            </p>
          )}

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleSplit}
          >
            <Scissors size={16} />
            {busy ? 'Dividiendo…' : 'Dividir PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
