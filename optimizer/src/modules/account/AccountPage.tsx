import React, { useState } from 'react';
import { CheckCircle2, CloudOff, Database, Save, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { updateAccountName } from '../../services/authService';
import { getAppConfig } from '../../services/firebaseConfig';
import { formatDateTime } from '../../utils/format';

export function AccountPage() {
  const { user, setUser, notify } = useApp();
  const [name, setName] = useState(user?.name ?? '');
  const config = getAppConfig();

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const updated = updateAccountName(name);
    if (updated) {
      setUser(updated);
      notify('Datos de perfil actualizados.', 'success');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">PERFIL Y PRIVACIDAD</div>
          <h1>Mi cuenta</h1>
          <p>Gestiona tus datos de acceso y revisa cómo separamos tu cuenta de tus archivos locales.</p>
        </div>
      </div>

      <div className="split-workspace">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Información de cuenta</h2>
              <p>Metadatos de acceso independientes del procesamiento de fotografías.</p>
            </div>
            <span className="pill emerald">
              <CheckCircle2 size={12} /> Activa
            </span>
          </div>

          <form onSubmit={handleSaveProfile}>
            <div className="field">
              <label htmlFor="acc-name">Nombre visible</label>
              <input
                id="acc-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="acc-email">Correo electrónico</label>
              <input id="acc-email" className="input" value={user?.email ?? ''} disabled />
            </div>

            <div className="field-row-2">
              <div className="field">
                <label>Plan actual</label>
                <input
                  className="input"
                  value={user?.plan === 'pro' ? 'Plan Profesional' : user?.plan === 'enterprise' ? 'Empresarial' : 'Plan Gratuito'}
                  disabled
                />
              </div>
              <div className="field">
                <label>Fecha de registro</label>
                <input
                  className="input"
                  value={user?.createdAt ? formatDateTime(user.createdAt) : '—'}
                  disabled
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              <Save size={15} /> Guardar cambios
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Arquitectura de privacidad y backend</h2>
              <p>Separación estricta entre identidad de cuenta y archivos de imagen.</p>
            </div>
            <UserCircle2 size={20} color="var(--accent-sky)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="info-callout">
              <CloudOff size={17} />
              <div>
                <b style={{ display: 'block', color: 'var(--text-primary)', marginBottom: 3 }}>
                  Tus fotografías nunca viajan a Firebase ni a servidores
                </b>
                Las imágenes originales y optimizadas se procesan exclusivamente con Canvas/Web
                Workers en tu dispositivo y se descargan directamente desde tu navegador.
              </div>
            </div>

            <div className="info-callout">
              <Database size={17} />
              <div>
                <b style={{ display: 'block', color: 'var(--text-primary)', marginBottom: 3 }}>
                  Historial y preferencias en IndexedDB
                </b>
                El historial de optimizaciones y favoritos persisten en la base de datos local de tu
                navegador entre sesiones.
              </div>
            </div>

            <div className="info-callout">
              <ShieldCheck size={17} />
              <div>
                <b style={{ display: 'block', color: 'var(--text-primary)', marginBottom: 3 }}>
                  Estado de conexión de cuenta:{' '}
                  {config.backendMode === 'firebase' ? 'Firebase Authentication' : 'Demostración'}
                </b>
                {config.backendMode === 'firebase'
                  ? 'Conectado mediante variables de entorno de producción.'
                  : 'Ejecutándose con proveedor de cuentas de demostración. Para producción, configura VITE_BACKEND_MODE=firebase y las claves públicas de Firebase en .env.'}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
