import { useRef, useState } from 'react';
import { FileImage } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertImagesToPdf, type ImagePageSize } from './service';
import { useApp } from '../../../../app/AppContext';

export function ImagesToPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<ImagePageSize>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [marginPt, setMarginPt] = useState(24);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleConvert() {
    if (files.length === 0) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await convertImagesToPdf(
        files,
        { pageSize, orientation, marginPt },
        setProgress,
        cancelRef.current
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-images-to-pdf',
        toolLabel: 'JPG / PNG a PDF',
        originalNames: files.map((f) => f.name),
        totalOriginalSize: res.originalSize,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF generado desde tus imágenes.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al generar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR A PDF"
      title="JPG / PNG a PDF"
      description="Convierte una o varias imágenes JPG, JPEG, PNG o WebP en un documento PDF ordenado."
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
            onFilesChange={(n) => {
              setFiles(n);
              setError(null);
              setResult(null);
            }}
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            acceptLabel="JPG · JPEG · PNG · WebP"
            allowedExtensions={['.jpg', '.jpeg', '.png', '.webp']}
            multiple
            reorderable
            disabled={busy}
            title="Arrastra tus imágenes JPG o PNG aquí"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Formato de página</h2>
              <p>Define tamaño, orientación y márgenes en puntos tipográficos.</p>
            </div>
          </div>

          <div className="field">
            <label htmlFor="imgpdf-size">Tamaño de página</label>
            <select
              id="imgpdf-size"
              className="select"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as ImagePageSize)}
            >
              <option value="A4">A4 (estándar internacional)</option>
              <option value="Letter">Carta / Letter</option>
              <option value="fit">Ajustar página al tamaño de cada imagen</option>
            </select>
          </div>

          {pageSize !== 'fit' && (
            <div className="field">
              <label htmlFor="imgpdf-ori">Orientación</label>
              <select
                id="imgpdf-ori"
                className="select"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
              >
                <option value="portrait">Vertical</option>
                <option value="landscape">Horizontal</option>
              </select>
            </div>
          )}

          <div className="range-block">
            <div className="range-block-head">
              <label htmlFor="imgpdf-margin">Margen</label>
              <strong>{marginPt} pt</strong>
            </div>
            <input
              id="imgpdf-margin"
              type="range"
              min={0}
              max={72}
              value={marginPt}
              onChange={(e) => setMarginPt(Number(e.target.value))}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <FileImage size={16} />
            {busy ? 'Creando PDF…' : `Convertir ${files.length || ''} imagen(es) a PDF`}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
