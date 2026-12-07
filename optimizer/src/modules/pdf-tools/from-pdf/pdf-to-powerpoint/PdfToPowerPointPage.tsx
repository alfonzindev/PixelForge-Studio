import { useRef, useState } from 'react';
import { Presentation } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { CancelToken, PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPdfToPowerPoint, type PptxExportMode } from './service';
import { useApp } from '../../../../app/AppContext';

export function PdfToPowerPointPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<PptxExportMode>('visual-slides');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);
  const cancelRef = useRef<CancelToken>({ cancelled: false });

  async function handleConvert() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    cancelRef.current = { cancelled: false };
    setBusy(true);
    try {
      const res = await convertPdfToPowerPoint(files[0], mode, setProgress, cancelRef.current);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-to-powerpoint',
        toolLabel: 'PDF a PowerPoint (.pptx)',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Archivo .pptx generado localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al convertir PDF a PowerPoint.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR DESDE PDF"
      title="PDF a PowerPoint"
      description="Convierte un PDF en diapositivas .pptx usando PptxGenJS directamente en tu navegador."
      limitationNote="Elige entre conservar el aspecto visual exacto de cada página (imagen + texto en notas del orador) o generar cuadros de texto editables simplificados. No se reconstruyen objetos vectoriales nativos de PowerPoint."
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
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="preset-grid" style={{ gridTemplateColumns: '1fr' }}>
            <button
              type="button"
              className={`preset-card ${mode === 'visual-slides' ? 'selected' : ''}`}
              onClick={() => setMode('visual-slides')}
            >
              <b>Fidelidad visual + Notas del orador</b>
              <span>Preserva el diseño exacto de cada página y coloca el texto extraído en notas.</span>
            </button>
            <button
              type="button"
              className={`preset-card ${mode === 'editable-text' ? 'selected' : ''}`}
              onClick={() => setMode('editable-text')}
            >
              <b>Diapositivas de texto editable</b>
              <span>Crea títulos y viñetas editables en PowerPoint a partir del texto del PDF.</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <Presentation size={16} />
            {busy ? 'Generando .pptx…' : 'Convertir PDF a PowerPoint'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
