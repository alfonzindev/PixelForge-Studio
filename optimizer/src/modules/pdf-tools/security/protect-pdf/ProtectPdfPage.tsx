import { useState } from 'react';
import { Lock } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { protectPdfFile } from './service';
import { useApp } from '../../../../app/AppContext';

export function ProtectPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [algorithm, setAlgorithm] = useState<'AES-256' | 'AES-128'>('AES-256');
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);
  const [allowAnnotating, setAllowAnnotating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleProtect() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await protectPdfFile(
        files[0],
        {
          userPassword,
          ownerPassword,
          allowPrinting,
          allowCopying,
          allowModifying,
          allowAnnotating,
          algorithm,
        },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-protect',
        toolLabel: `Proteger PDF (${algorithm})`,
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF cifrado con contraseña localmente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cifrar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="SEGURIDAD PDF"
      title="Proteger PDF"
      description="Cifra tus documentos PDF localmente con AES-256/AES-128, contraseña de apertura y restricciones de permisos."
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
            accept="application/pdf,.pdf"
            acceptLabel="Solo PDF (.pdf)"
            allowedExtensions={['.pdf']}
            disabled={busy}
            onValidationError={setError}
          />
        </section>

        <section className="panel">
          <div className="field">
            <label htmlFor="prot-upass">Contraseña de apertura (obligatoria)</label>
            <input
              id="prot-upass"
              className="input"
              type="password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
              placeholder="Clave requerida para abrir el PDF"
            />
          </div>

          <div className="field">
            <label htmlFor="prot-opass">Contraseña de propietario (opcional)</label>
            <input
              id="prot-opass"
              className="input"
              type="password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Para administrar permisos (si se omite, usa la misma)"
            />
          </div>

          <div className="field">
            <label htmlFor="prot-alg">Algoritmo de cifrado</label>
            <select
              id="prot-alg"
              className="select"
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value as 'AES-256' | 'AES-128')}
            >
              <option value="AES-256">AES-256 (ISO 32000-2 · Máxima seguridad)</option>
              <option value="AES-128">AES-128 (Alta compatibilidad con visores antiguos)</option>
            </select>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Permitir impresión</b>
              <span>Autoriza imprimir el documento en alta resolución.</span>
            </div>
            <label className="switch">
              <input type="checkbox" checked={allowPrinting} onChange={(e) => setAllowPrinting(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Permitir copiar texto</b>
              <span>Habilita la selección y copia de texto e imágenes.</span>
            </div>
            <label className="switch">
              <input type="checkbox" checked={allowCopying} onChange={(e) => setAllowCopying(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Permitir modificaciones</b>
              <span>Habilita edición de contenido y ensamblado de páginas.</span>
            </div>
            <label className="switch">
              <input type="checkbox" checked={allowModifying} onChange={(e) => setAllowModifying(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Permitir anotaciones y formularios</b>
              <span>Permite comentarios y llenado de campos.</span>
            </div>
            <label className="switch">
              <input type="checkbox" checked={allowAnnotating} onChange={(e) => setAllowAnnotating(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || !userPassword.trim() || busy}
            onClick={handleProtect}
          >
            <Lock size={16} />
            {busy ? 'Cifrando PDF…' : 'Proteger PDF con contraseña'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
