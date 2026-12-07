import { useState } from 'react';
import { FormInput, Plus, Trash2 } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { inspectPdfFormFields, savePdfFormChanges, type DetectedFormField } from './service';
import { useApp } from '../../../../app/AppContext';

export function FormsPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [fields, setFields] = useState<DetectedFormField[]>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFields, setNewFields] = useState<Array<{ name: string; page: number; label: string }>>([]);
  const [flatten, setFlatten] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setFields([]);
    setNewFields([]);
    setError(null);
    setResult(null);
    if (!next[0]) return;
    try {
      const detected = await inspectPdfFormFields(next[0]);
      setFields(detected);
    } catch {
      setError('No se pudieron inspeccionar los campos del PDF.');
    }
  }

  function updateField(name: string, value: string | boolean) {
    setFields((prev) => prev.map((f) => (f.name === name ? { ...f, value } : f)));
  }

  function addNewField() {
    const clean = newFieldName.trim();
    if (!clean) return;
    setNewFields((prev) => [...prev, { name: clean, page: 1, label: clean }]);
    setNewFieldName('');
  }

  async function handleSave() {
    if (!files[0]) return;
    setError(null);
    setBusy(true);
    try {
      const res = await savePdfFormChanges(files[0], fields, newFields, flatten, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-forms',
        toolLabel: 'Formularios PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Formulario PDF guardado correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el formulario.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="EDITAR PDF"
      title="Formularios PDF"
      description="Detecta y rellena campos AcroForm existentes, crea nuevos campos interactivos o aplana el formulario."
      busy={busy}
      progress={progress}
      error={error}
      result={result}
    >
      <div className="split-workspace">
        <section className="panel">
          <PdfDropzone
            files={files}
            onFilesChange={handleFileSelect}
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />

          {files.length > 0 && (
            <div style={{ marginTop: 18 }}>
              <b style={{ display: 'block', fontSize: 13, marginBottom: 10 }}>
                Campos AcroForm detectados ({fields.length})
              </b>

              {fields.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Este PDF no tiene campos de formulario existentes. Puedes crear nuevos campos
                  interactivos en el panel derecho.
                </p>
              ) : (
                fields.map((f) => (
                  <div className="field" key={f.name}>
                    <label>{f.name}</label>
                    {f.kind === 'text' && (
                      <input
                        className="input"
                        value={String(f.value)}
                        onChange={(e) => updateField(f.name, e.target.value)}
                      />
                    )}
                    {f.kind === 'checkbox' && (
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(f.value)}
                          onChange={(e) => updateField(f.name, e.target.checked)}
                        />
                        <span>Marcado</span>
                      </label>
                    )}
                    {(f.kind === 'dropdown' || f.kind === 'radio') && (
                      <select
                        className="select"
                        value={String(f.value)}
                        onChange={(e) => updateField(f.name, e.target.value)}
                      >
                        <option value="">Seleccionar…</option>
                        {(f.options ?? []).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Añadir nuevos campos interactivos</h2>
              <p>Crea campos de texto rellenables en la página 1.</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              className="input"
              value={newFieldName}
              onChange={(e) => setNewFieldName(e.target.value)}
              placeholder="Ej. nombre_completo"
              disabled={files.length === 0}
            />
            <button
              type="button"
              className="btn btn-ghost"
              disabled={files.length === 0 || !newFieldName.trim()}
              onClick={addNewField}
            >
              <Plus size={15} /> Añadir
            </button>
          </div>

          {newFields.map((nf, i) => (
            <div className="pdf-file-row" key={`${nf.name}-${i}`} style={{ marginBottom: 8 }}>
              <span style={{ flex: 1, fontSize: 12 }}>Campo texto: <b>{nf.name}</b></span>
              <button
                type="button"
                className="icon-button danger"
                onClick={() => setNewFields((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}

          <div className="toggle-row" style={{ marginTop: 14 }}>
            <div className="toggle-row-text">
              <b>Aplanar formulario al guardar</b>
              <span>Convierte los valores rellenados en contenido fijo no editable.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={flatten}
                onChange={(e) => setFlatten(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || busy}
            onClick={handleSave}
          >
            <FormInput size={16} />
            {busy ? 'Guardando…' : 'Guardar formulario PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
