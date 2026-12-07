import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Trash2, Upload } from 'lucide-react';
import { formatBytes } from '../../../utils/format';

interface PdfDropzoneProps {
  files: File[];
  onFilesChange: (next: File[]) => void;
  accept: string;
  acceptLabel: string;
  allowedExtensions: string[];
  multiple?: boolean;
  reorderable?: boolean;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
  onValidationError?: (msg: string) => void;
}

export function PdfDropzone({
  files,
  onFilesChange,
  accept,
  acceptLabel,
  allowedExtensions,
  multiple = false,
  reorderable = false,
  title = 'Arrastra y suelta tus archivos aquí',
  subtitle = 'Procesamiento 100% local en tu navegador · tus archivos nunca salen de tu equipo',
  disabled = false,
  onValidationError,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function validateAndAdd(list: FileList | File[] | null) {
    if (!list || disabled) return;
    const incoming = Array.from(list);
    const valid: File[] = [];
    const rejected: string[] = [];

    for (const f of incoming) {
      const lower = f.name.toLowerCase();
      const ok = allowedExtensions.some((ext) => lower.endsWith(ext.toLowerCase()));
      if (ok) valid.push(f);
      else rejected.push(f.name);
    }

    if (rejected.length > 0) {
      onValidationError?.(
        `Formato no válido (${rejected.slice(0, 3).join(', ')}). Formatos aceptados: ${acceptLabel}.`
      );
    }

    if (valid.length > 0) {
      onFilesChange(multiple ? [...files, ...valid] : [valid[0]]);
    }
  }

  function moveFile(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onFilesChange(copy);
  }

  return (
    <div>
      <div
        className={`dropzone-area ${dragging ? 'dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          validateAndAdd(e.dataTransfer.files);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          disabled={disabled}
          onChange={(e) => {
            validateAndAdd(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="dropzone-icon">
          <Upload size={22} />
        </div>
        <b>{title}</b>
        <span>{subtitle}</span>
        <span className="pill sky" style={{ marginTop: 4 }}>
          {acceptLabel}
        </span>
      </div>

      {files.length > 0 && (
        <div className="pdf-file-list">
          <div className="pdf-file-list-head">
            <b>
              {files.length} archivo{files.length === 1 ? '' : 's'} seleccionado
              {files.length === 1 ? '' : 's'}
            </b>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={disabled}
              onClick={() => onFilesChange([])}
            >
              <Trash2 size={13} /> Limpiar
            </button>
          </div>

          {files.map((file, idx) => (
            <div className="pdf-file-row" key={`${file.name}-${file.size}-${idx}`}>
              <span className="stat-icon" style={{ width: 34, height: 34 }}>
                <FileText size={16} />
              </span>
              <div className="pdf-file-meta">
                <b>{file.name}</b>
                <span>{formatBytes(file.size)}</span>
              </div>
              {reorderable && files.length > 1 && (
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="icon-button"
                    disabled={disabled || idx === 0}
                    onClick={() => moveFile(idx, -1)}
                    title="Subir"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    disabled={disabled || idx === files.length - 1}
                    onClick={() => moveFile(idx, 1)}
                    title="Bajar"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="icon-button danger"
                disabled={disabled}
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
                title="Quitar archivo"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
