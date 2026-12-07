import React, { useRef, useState } from 'react';
import { FolderOpen, ImagePlus, Upload } from 'lucide-react';
import { extractDroppedImages, filterImageFiles } from '../utils/fileCollector';

interface DropzoneProps {
  onFilesAdded: (files: File[]) => void;
  multiple?: boolean;
  allowFolders?: boolean;
  title?: string;
  subtitle?: string;
  formatsHint?: string;
}

export function Dropzone({
  onFilesAdded,
  multiple = true,
  allowFolders = true,
  title = 'Arrastra y suelta tus imágenes o carpetas aquí',
  subtitle = 'El procesamiento ocurre íntegramente en tu navegador',
  formatsHint = 'JPG · JPEG · PNG · WEBP · AVIF',
}: DropzoneProps) {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const files = await extractDroppedImages(e.dataTransfer);
    if (files.length > 0) {
      onFilesAdded(multiple ? files : [files[0]]);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const valid = filterImageFiles(e.target.files);
    if (valid.length > 0) {
      onFilesAdded(multiple ? valid : [valid[0]]);
    }
    e.target.value = '';
  }

  return (
    <div
      className={`dropzone-area ${dragging ? 'dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          fileInputRef.current?.click();
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        hidden
        onChange={handleFileChange}
      />

      {allowFolders && multiple && (
        <input
          ref={folderInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          webkitdirectory=""
          onChange={handleFileChange}
        />
      )}

      <div className="dropzone-icon">
        <Upload size={22} />
      </div>

      <b>{title}</b>
      <span>{subtitle}</span>
      <span style={{ fontSize: 11, letterSpacing: '0.7px', opacity: 0.8 }}>{formatsHint}</span>

      <div
        className="dropzone-actions"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus size={15} />
          {multiple ? 'Seleccionar imágenes' : 'Elegir imagen'}
        </button>

        {allowFolders && multiple && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => folderInputRef.current?.click()}
          >
            <FolderOpen size={15} />
            Seleccionar carpeta
          </button>
        )}
      </div>
    </div>
  );
}
