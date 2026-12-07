import React, { useEffect, useRef, useState } from 'react';
import { Eraser, FilePenLine } from 'lucide-react';
import { PdfDropzone } from '../../shared/PdfDropzone';
import { PdfToolShell } from '../../shared/PdfToolShell';
import { loadPdfJsDocument, renderPdfPageToCanvas } from '../../shared/pdfCore';
import type { PdfProcessProgress, PdfProcessResult } from '../../shared/types';
import { signPdfDocument } from './service';
import { useApp } from '../../../../app/AppContext';

export function SignPdfPage() {
  const { recordPdfProcessRun, notify } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [activePage, setActivePage] = useState(1);
  const [previewUrl, setPreviewUrl] = useState('');

  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('Alfonso R.');
  const [sigDataUrl, setSigDataUrl] = useState('');
  const [signerLabel, setSignerLabel] = useState('');
  const [includeDate, setIncludeDate] = useState(true);
  const [xPct, setXPct] = useState(72);
  const [yPct, setYPct] = useState(82);
  const [widthPct, setWidthPct] = useState(26);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfProcessProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PdfProcessResult | null>(null);

  const padRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (sigMode === 'type') {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 140;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#0f2747';
        ctx.font = 'italic 54px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(typedSig || 'Firma', c.width / 2, c.height / 2);
        setSigDataUrl(c.toDataURL('image/png'));
      }
    }
  }, [sigMode, typedSig]);

  async function renderPage(file: File, pageNum: number) {
    const pdfDoc = await loadPdfJsDocument(file);
    setNumPages(pdfDoc.numPages);
    const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, 1.35);
    setPreviewUrl(canvas.toDataURL('image/jpeg', 0.88));
    await pdfDoc.destroy();
  }

  async function handleFileSelect(next: File[]) {
    setFiles(next);
    setActivePage(1);
    setPreviewUrl('');
    setError(null);
    setResult(null);
    if (!next[0]) return;
    try {
      await renderPage(next[0], 1);
    } catch {
      setError('No se pudo cargar la vista previa del PDF.');
    }
  }

  function pointerCoords(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = padRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function handlePadDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = padRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const ctx = canvas.getContext('2d')!;
    const { x, y } = pointerCoords(e);
    ctx.strokeStyle = '#0f2747';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function handlePadMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current || !padRef.current) return;
    const ctx = padRef.current.getContext('2d')!;
    const { x, y } = pointerCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function handlePadUp() {
    if (!drawingRef.current || !padRef.current) return;
    drawingRef.current = false;
    setSigDataUrl(padRef.current.toDataURL('image/png'));
  }

  function clearPad() {
    const canvas = padRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setSigDataUrl('');
  }

  function handleUploadSig(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setSigDataUrl(String(reader.result));
    reader.readAsDataURL(f);
  }

  async function handleSign() {
    if (!files[0] || !sigDataUrl) return;
    setError(null);
    setBusy(true);
    try {
      const res = await signPdfDocument(
        files[0],
        sigDataUrl,
        { page: activePage, xPct, yPct, widthPct, signerLabel, includeDate },
        setProgress
      );
      setResult(res);
      await recordPdfProcessRun({
        tool: 'pdf-sign',
        toolLabel: 'Firmar PDF',
        originalNames: [files[0].name],
        totalOriginalSize: files[0].size,
        outputName: res.filename,
        outputBlob: res.blob,
        format: res.format,
        pageCount: res.pageCount,
      });
      notify('Documento firmado correctamente.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al firmar el PDF.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PdfToolShell
      categoryLabel="SEGURIDAD PDF"
      title="Firmar PDF"
      description="Dibuja, escribe o sube tu firma y colócala visualmente haciendo clic sobre cualquier página."
      limitationNote="Aplica una firma gráfica manuscrita/visual dentro del documento. No sustituye certificados digitales criptográficos X.509/PKI."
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

          {previewUrl && (
            <div className="pdf-canvas-stage" style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={activePage <= 1}
                  onClick={() => {
                    const next = activePage - 1;
                    setActivePage(next);
                    void renderPage(files[0], next);
                  }}
                >
                  Anterior
                </button>
                <span style={{ fontSize: 12, fontWeight: 700 }}>
                  Página {activePage} de {numPages}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={activePage >= numPages}
                  onClick={() => {
                    const next = activePage + 1;
                    setActivePage(next);
                    void renderPage(files[0], next);
                  }}
                >
                  Siguiente
                </button>
              </div>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Haz clic en la página para ubicar tu firma
              </span>
              <div
                className="pdf-interactive-frame"
                style={{ maxWidth: 420, cursor: 'crosshair' }}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setXPct(Math.round(((e.clientX - rect.left) / rect.width) * 100));
                  setYPct(Math.round(((e.clientY - rect.top) / rect.height) * 100));
                }}
              >
                <img src={previewUrl} alt="Vista previa" />
                {sigDataUrl && (
                  <img
                    src={sigDataUrl}
                    alt="Firma"
                    style={{
                      position: 'absolute',
                      left: `${xPct}%`,
                      top: `${yPct}%`,
                      width: `${widthPct}%`,
                      transform: 'translate(-50%, -50%)',
                      border: '1px dashed #4e83bb',
                      background: 'rgba(255,255,255,0.45)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${sigMode === 'draw' ? 'active' : ''}`}
              onClick={() => setSigMode('draw')}
            >
              Dibujar
            </button>
            <button
              type="button"
              className={`tab-btn ${sigMode === 'type' ? 'active' : ''}`}
              onClick={() => setSigMode('type')}
            >
              Escribir
            </button>
            <button
              type="button"
              className={`tab-btn ${sigMode === 'upload' ? 'active' : ''}`}
              onClick={() => setSigMode('upload')}
            >
              Subir PNG
            </button>
          </div>

          {sigMode === 'draw' && (
            <div style={{ marginBottom: 14 }}>
              <canvas
                ref={padRef}
                width={480}
                height={150}
                className="pdf-signature-pad"
                onPointerDown={handlePadDown}
                onPointerMove={handlePadMove}
                onPointerUp={handlePadUp}
                onPointerLeave={handlePadUp}
              />
              <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={clearPad}>
                <Eraser size={13} /> Limpiar lienzo
              </button>
            </div>
          )}

          {sigMode === 'type' && (
            <div className="field">
              <label htmlFor="sig-typed">Texto de firma</label>
              <input
                id="sig-typed"
                className="input"
                value={typedSig}
                onChange={(e) => setTypedSig(e.target.value)}
              />
            </div>
          )}

          {sigMode === 'upload' && (
            <div className="field">
              <label htmlFor="sig-upload">Imagen de firma (PNG transparente recomendado)</label>
              <input
                id="sig-upload"
                className="input"
                style={{ paddingTop: 7 }}
                type="file"
                accept="image/png,.png"
                onChange={handleUploadSig}
              />
            </div>
          )}

          <div className="range-block">
            <div className="range-block-head">
              <span>Tamaño de la firma</span>
              <strong>{widthPct}%</strong>
            </div>
            <input
              type="range"
              min={10}
              max={55}
              value={widthPct}
              onChange={(e) => setWidthPct(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="sig-label">Nombre / pie de firma (opcional)</label>
            <input
              id="sig-label"
              className="input"
              value={signerLabel}
              onChange={(e) => setSignerLabel(e.target.value)}
              placeholder="Ej. Alfonso Rodríguez · Director"
            />
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Incluir fecha debajo de la firma</b>
              <span>Estampa la fecha local actual junto a la rúbrica.</span>
            </div>
            <label className="switch">
              <input type="checkbox" checked={includeDate} onChange={(e) => setIncludeDate(e.target.checked)} />
              <span className="switch-track" />
            </label>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-full btn-large"
            disabled={files.length === 0 || !sigDataUrl || busy}
            onClick={handleSign}
          >
            <FilePenLine size={16} />
            {busy ? 'Firmando PDF…' : 'Incrustar firma y exportar'}
          </button>
        </section>
      </div>
    </PdfToolShell>
  );
}
