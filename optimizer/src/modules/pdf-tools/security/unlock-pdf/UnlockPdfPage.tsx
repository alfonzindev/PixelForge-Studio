import { useState } from 'react';
import { Unlock } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { unlockPdfFile } from './service';
import { useApp } from '../../../../app/AppContext';

export function UnlockPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  async function handleUnlock() {
    if (!files[0]) return;
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await unlockPdfFile(files[0], password, setProgress);
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-unlock',
        toolLabel: 'Desbloquear PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('PDF desbloqueado correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo desbloquear el archivo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="SEGURIDAD PDF"
      title="Desbloquear PDF"
      description="Genera una copia sin contraseña de un PDF protegido introduciendo su clave autorizada."
      limitationNote="Esta herramienta solo desbloquea documentos cuando el usuario proporciona la contraseña válida. No realiza ataques de fuerza bruta ni elude cifrados sin autorización."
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
            <label htmlFor="unlock-pass">Contraseña actual del PDF</label>
            <input
              id="unlock-pass"
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa la contraseña autorizada"
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || !password.trim() || busy}
            onClick={handleUnlock}
          >
            <Unlock size={16} />
            {busy ? 'Desbloqueando…' : 'Desbloquear PDF'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
