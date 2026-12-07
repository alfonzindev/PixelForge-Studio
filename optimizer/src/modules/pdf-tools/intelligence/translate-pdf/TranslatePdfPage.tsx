import { useState } from 'react';
import { ArrowDownToLine, Languages } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import {
  detectBrowserOnDeviceTranslator,
  exportTranslatedSegmentsAsPdf,
  extractAndTranslatePdfLocally,
  type TranslatedSegment,
} from './service';
import { useApp } from '../../../../app/AppContext';

export function TranslatePdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [sourceLang, setSourceLang] = useState('es');
  const [targetLang, setTargetLang] = useState('en');
  const [segments, setSegments] = useState<TranslatedSegment[]>([]);
  const [usedOnDeviceModel, setUsedOnDeviceModel] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  const hasNativeTranslator = Boolean(detectBrowserOnDeviceTranslator());

  async function handleExtractOrTranslate() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setSegments([]);
    setBusy(true);
    try {
      const out = await extractAndTranslatePdfLocally(files[0], sourceLang, targetLang, setProgress);
      setSegments(out.segments);
      setUsedOnDeviceModel(out.usedOnDeviceModel);
      notify(
        out.usedOnDeviceModel
          ? 'Traducción neuronal local completada en tu dispositivo.'
          : 'Texto extraído en el editor bilingüe offline para revisión/traducción manual.',
        out.usedOnDeviceModel ? 'success' : 'info'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar el documento.');
    } finally {
      setBusy(false);
    }
  }

  async function handleExportPdf() {
    if (!files[0] || segments.length === 0) return;
    setError(null);
    try {
      const res = await exportTranslatedSegmentsAsPdf(files[0], segments, targetLang);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-translate',
        toolLabel: `Traducir PDF (${sourceLang.toUpperCase()}→${targetLang.toUpperCase()})`,
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF traducido generado localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al exportar el PDF traducido.');
    }
  }

  return (
    <PdfToolShell
      categoryLabel="PDF INTELLIGENCE"
      title="Traducir PDF"
      description="Traduce documentos sin enviar datos a servicios externos mediante el motor local del navegador (cuando está disponible) y un editor bilingüe offline."
      limitationNote={
        hasNativeTranslator
          ? 'Tu navegador soporta la API local Translator on-device: la traducción se ejecuta en tu equipo sin enviar el documento a internet.'
          : 'Tu navegador actual no expone un modelo neuronal de traducción integrado (Chrome Built-in Translator / paquete ONNX MarianMT local). Nunca enviamos tus PDFs a traductores en la nube: se extrae cada párrafo en un editor bilingüe local para traducirlo/editarlo sin conexión y exportarlo a PDF.'
      }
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
              setSegments([]);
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
          <div className="field-row-2">
            <div className="field">
              <label htmlFor="tr-src">Idioma origen</label>
              <select
                id="tr-src"
                className="select"
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
              >
                <option value="es">Español</option>
                <option value="en">Inglés</option>
                <option value="fr">Francés</option>
                <option value="de">Alemán</option>
                <option value="pt">Portugués</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="tr-dst">Idioma destino</label>
              <select
                id="tr-dst"
                className="select"
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
              >
                <option value="en">Inglés</option>
                <option value="es">Español</option>
                <option value="fr">Francés</option>
                <option value="de">Alemán</option>
                <option value="pt">Portugués</option>
              </select>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <span className={`pill ${hasNativeTranslator ? 'emerald' : 'amber'}`}>
              {hasNativeTranslator
                ? 'Modelo local del navegador disponible'
                : 'Requiere modelo neuronal local adicional para traducción automática'}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleExtractOrTranslate}
          >
            <Languages size={16} />
            {busy
              ? 'Procesando segmentos…'
              : hasNativeTranslator
                ? 'Traducir en dispositivo'
                : 'Extraer al editor bilingüe local'}
          </button>
        </section>
      </div>

      {segments.length > 0 && (
        <section className="panel" style={{ marginTop: 18 }}>
          <div className="panel-heading">
            <div>
              <h2>
                Editor bilingüe ({segments.length} segmento{segments.length === 1 ? '' : 's'})
              </h2>
              <p>
                {usedOnDeviceModel
                  ? 'Revisa o perfecciona la traducción generada localmente antes de exportar.'
                  : 'Edita cada párrafo en la columna derecha para producir el documento final sin conexión.'}
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportPdf}>
              <ArrowDownToLine size={14} /> Exportar PDF traducido
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 440, overflow: 'auto' }}>
            {segments.map((seg) => (
              <div className="field-row-2" key={seg.id}>
                <div
                  style={{
                    padding: 10,
                    borderRadius: 9,
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 12,
                    lineHeight: 1.55,
                  }}
                >
                  <span className="pill" style={{ marginBottom: 6 }}>
                    Pág. {seg.pageNumber} · Original
                  </span>
                  <div>{seg.source}</div>
                </div>
                <textarea
                  className="textarea"
                  value={seg.translated}
                  onChange={(e) =>
                    setSegments((prev) =>
                      prev.map((s) => (s.id === seg.id ? { ...s, translated: e.target.value } : s))
                    )
                  }
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </PdfToolShell>
  );
}
