import { useEffect, useState } from 'react';
import { Database, Moon, Save, Sun, Trash2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { estimateLocalStorageUsage } from '../../services/indexedDb';
import type { ImageMimeFormat } from '../../types';
import { formatBytes } from '../../utils/format';

export function PreferencesPage() {
  const { preferences, updatePreferences, resetAllLocalData, notify } = useApp();

  const [defaultFormat, setDefaultFormat] = useState<ImageMimeFormat>(preferences.defaultFormat);
  const [defaultQuality, setDefaultQuality] = useState(preferences.defaultQuality);
  const [defaultMaxWidth, setDefaultMaxWidth] = useState(preferences.defaultMaxWidth);
  const [defaultMaxHeight, setDefaultMaxHeight] = useState(preferences.defaultMaxHeight);
  const [keepAspectRatio, setKeepAspectRatio] = useState(preferences.keepAspectRatio);
  const [filenameSuffix, setFilenameSuffix] = useState(preferences.filenameSuffix);
  const [autoZipThreshold, setAutoZipThreshold] = useState(preferences.autoZipThreshold);
  const [keepTemporaryLocalBlobs, setKeepTemporaryLocalBlobs] = useState(
    preferences.keepTemporaryLocalBlobs
  );

  const [usage, setUsage] = useState({
    historyCount: 0,
    favoritesCount: 0,
    cachedBlobCount: 0,
    cachedBlobBytes: 0,
  });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    void estimateLocalStorageUsage().then(setUsage);
  }, [preferences]);

  async function handleSave() {
    await updatePreferences({
      defaultFormat,
      defaultQuality,
      defaultMaxWidth,
      defaultMaxHeight,
      keepAspectRatio,
      filenameSuffix,
      autoZipThreshold,
      keepTemporaryLocalBlobs,
    });
    notify('Preferencias guardadas en este navegador.', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">AJUSTES PERSONALES</div>
          <h1>Preferencias</h1>
          <p>Personaliza apariencia, valores predeterminados de exportación y almacenamiento local.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          <Save size={15} /> Guardar preferencias
        </button>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Apariencia y valores predeterminados</h2>
              <p>Se aplican automáticamente al abrir las herramientas de optimización.</p>
            </div>
          </div>

          <div className="field">
            <label>Tema visual</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                className={`btn ${preferences.theme === 'light' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => updatePreferences({ theme: 'light' })}
              >
                <Sun size={15} /> Tema claro
              </button>
              <button
                type="button"
                className={`btn ${preferences.theme === 'dark' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => updatePreferences({ theme: 'dark' })}
              >
                <Moon size={15} /> Tema oscuro
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="pref-fmt">Formato predeterminado</label>
            <select
              id="pref-fmt"
              className="select"
              value={defaultFormat}
              onChange={(e) => setDefaultFormat(e.target.value as ImageMimeFormat)}
            >
              <option value="image/webp">WebP</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/png">PNG</option>
              <option value="image/avif">AVIF</option>
            </select>
          </div>

          <div className="range-block">
            <div className="range-block-head">
              <label htmlFor="pref-q">Calidad predeterminada</label>
              <strong>{defaultQuality}%</strong>
            </div>
            <input
              id="pref-q"
              type="range"
              min={30}
              max={100}
              value={defaultQuality}
              onChange={(e) => setDefaultQuality(Number(e.target.value))}
            />
          </div>

          <div className="field-row-2">
            <div className="field">
              <label htmlFor="pref-w">Ancho máximo por defecto (px)</label>
              <input
                id="pref-w"
                className="input"
                type="number"
                min={200}
                max={12000}
                value={defaultMaxWidth}
                onChange={(e) => setDefaultMaxWidth(Math.max(200, Number(e.target.value)))}
              />
            </div>
            <div className="field">
              <label htmlFor="pref-h">Alto máximo por defecto (px)</label>
              <input
                id="pref-h"
                className="input"
                type="number"
                min={200}
                max={12000}
                value={defaultMaxHeight}
                onChange={(e) => setDefaultMaxHeight(Math.max(200, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Conservar proporciones por defecto</b>
              <span>Evita recortes o distorsiones al redimensionar.</span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={keepAspectRatio}
                onChange={(e) => setKeepAspectRatio(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Descargas y datos locales (IndexedDB)</h2>
              <p>Control total sobre lo que se guarda exclusivamente en tu dispositivo.</p>
            </div>
          </div>

          <div className="field">
            <label htmlFor="pref-suffix">Sufijo predeterminado al descargar</label>
            <input
              id="pref-suffix"
              className="input"
              value={filenameSuffix}
              onChange={(e) => setFilenameSuffix(e.target.value)}
              placeholder="Ej. -opt (dejar vacío para mantener nombre original)"
            />
          </div>

          <div className="field">
            <label htmlFor="pref-zip">Sugerir descarga en ZIP a partir de (archivos)</label>
            <input
              id="pref-zip"
              className="input"
              type="number"
              min={2}
              max={50}
              value={autoZipThreshold}
              onChange={(e) => setAutoZipThreshold(Math.max(2, Number(e.target.value)))}
            />
          </div>

          <div className="toggle-row">
            <div className="toggle-row-text">
              <b>Permitir re-descarga rápida desde historial</b>
              <span>
                Conserva temporalmente los últimos resultados ligeros (&le; 8 MB) en IndexedDB. No
                almacena archivos originales completos.
              </span>
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={keepTemporaryLocalBlobs}
                onChange={(e) => setKeepTemporaryLocalBlobs(e.target.checked)}
              />
              <span className="switch-track" />
            </label>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Database size={16} color="var(--accent-sky)" />
              <b style={{ fontSize: 13 }}>Uso actual en este navegador</b>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              <div>• Registros en historial: <b>{usage.historyCount}</b></div>
              <div>• Favoritos guardados: <b>{usage.favoritesCount}</b></div>
              <div>
                • Caché temporal para re-descarga: <b>{usage.cachedBlobCount} archivos</b> (
                {formatBytes(usage.cachedBlobBytes)})
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-danger btn-full"
            onClick={() => setConfirmReset(true)}
          >
            <Trash2 size={15} /> Limpiar todos los datos locales
          </button>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        danger
        title="¿Limpiar todos los datos locales?"
        description="Se eliminará todo tu historial de procesos, configuraciones favoritas, caché temporal y preferencias almacenadas en IndexedDB. Tu sesión de cuenta seguirá activa."
        confirmLabel="Sí, borrar datos locales"
        onCancel={() => setConfirmReset(false)}
        onConfirm={async () => {
          await resetAllLocalData();
          const refreshed = await estimateLocalStorageUsage();
          setUsage(refreshed);
          setConfirmReset(false);
          notify('Todos los datos locales fueron eliminados.', 'success');
        }}
      />
    </div>
  );
}
