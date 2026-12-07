import { useState } from 'react';
import { Presentation } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { convertPowerPointToPdf } from './service';
import { useApp } from '../../../../app/AppContext';

export function PowerPointToPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleConvert() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await convertPowerPointToPdf(files[0], setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-powerpoint-to-pdf',
        toolLabel: 'PowerPoint a PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Presentación convertida a PDF.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el archivo PowerPoint.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="CONVERTIR A PDF"
      title="PowerPoint a PDF"
      description="Extrae diapositivas de presentaciones .pptx localmente y genera un PDF panorámico 16:9."
      limitationNote="Analiza el XML interno del .pptx sin servidores externos, generando diapositivas limpias con títulos y viñetas seleccionables. Gráficos SmartArt, transiciones y estilos maestros complejos de PowerPoint no se replican visualmente de forma exacta."
      busy={busy}
      progress={progress}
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
            accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
            acceptLabel="PowerPoint (.pptx)"
            allowedExtensions={['.pptx']}
            disabled={busy}
            title="Arrastra tu presentación PowerPoint (.pptx)"
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Exportación 16:9</h2>
              <p>Cada diapositiva del archivo .pptx genera una página panorámica en el PDF final.</p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleConvert}
          >
            <Presentation size={16} />
            {busy ? 'Convirtiendo…' : 'Convertir PowerPoint a PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
