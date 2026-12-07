import React, { useState } from 'react';
import { Globe, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../../app/AdminContext';
import { getAdminConfig } from '../../services/firebaseConfig';
import { hasPermission } from '../../services/permissions';

export function SettingsPage() {
  const { admin, settings, updateSettings, resetDemoData } = useAdmin();
  const [form, setForm] = useState(settings);
  const config = getAdminConfig();
  const canManage = hasPermission(admin?.role, 'settings:manage');

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    updateSettings(form);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="eyebrow">INFRAESTRUCTURA Y DESPLIEGUE</div>
          <h1>Configuración del sistema</h1>
          <p>Dominios por entorno, controles de registro y lista de verificación de seguridad para producción.</p>
        </div>
      </div>

      <div className="grid-equal-2">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Dominios y políticas de plataforma</h2>
              <p>Configura las URLs de despliegue independientes (sin depender de localhost).</p>
            </div>
            <Globe size={19} color="var(--accent-indigo)" />
          </div>

          <form onSubmit={handleSave}>
            <div className="field">
              <label htmlFor="set-pub">Dominio público (Optimizer)</label>
              <input
                id="set-pub"
                className="input"
                type="url"
                value={form.publicDomain}
                onChange={(e) => setForm({ ...form, publicDomain: e.target.value })}
                disabled={!canManage}
              />
            </div>

            <div className="field">
              <label htmlFor="set-adm">Dominio privado (Admin Center)</label>
              <input
                id="set-adm"
                className="input"
                type="url"
                value={form.adminDomain}
                onChange={(e) => setForm({ ...form, adminDomain: e.target.value })}
                disabled={!canManage}
              />
            </div>

            <div className="field">
              <label htmlFor="set-timeout">Expiración de sesión administrativa (minutos)</label>
              <input
                id="set-timeout"
                className="input"
                type="number"
                min={10}
                max={480}
                value={form.sessionTimeoutMinutes}
                onChange={(e) => setForm({ ...form, sessionTimeoutMinutes: Number(e.target.value) })}
                disabled={!canManage}
              />
            </div>

            <div className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <input
                id="set-reg"
                type="checkbox"
                checked={form.allowNewRegistrations}
                onChange={(e) => setForm({ ...form, allowNewRegistrations: e.target.checked })}
                disabled={!canManage}
              />
              <label htmlFor="set-reg" style={{ margin: 0 }}>
                Permitir nuevos registros de usuarios en la aplicación pública
              </label>
            </div>

            <div className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <input
                id="set-maint"
                type="checkbox"
                checked={form.maintenanceBanner}
                onChange={(e) => setForm({ ...form, maintenanceBanner: e.target.checked })}
                disabled={!canManage}
              />
              <label htmlFor="set-maint" style={{ margin: 0 }}>
                Mostrar aviso de mantenimiento programado
              </label>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button type="submit" className="btn btn-primary" disabled={!canManage}>
                <Save size={15} /> Guardar configuración
              </button>
              {config.backendMode === 'demo' && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={resetDemoData}
                >
                  <RotateCcw size={15} /> Restablecer datos demo
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Seguridad y preparación para Firebase</h2>
              <p>Arquitectura obligatoria antes de exponer el panel en producción.</p>
            </div>
            <ShieldCheck size={19} color="var(--accent-emerald)" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="info-callout">
              <div>
                <b>Modo actual:</b>{' '}
                {config.backendMode === 'firebase' ? 'Producción (Firebase)' : 'Demostración local'}
                <br />
                <b>URL Admin detectada:</b> {config.adminAppUrl}
                <br />
                <b>URL Pública configurada:</b> {config.publicSiteUrl}
              </div>
            </div>

            <div style={{ fontSize: 12, lineHeight: 1.8, color: 'var(--text-secondary)' }}>
              <div>1. Desplegar <code>firebase/firestore.rules</code> con validación de Custom Claims (<code>role</code>) y bloqueo de cuentas suspendidas.</div>
              <div>2. Proteger el subdominio <code>admin.pixelforge.com</code> mediante Firebase Auth + verificación de rol en backend (Cloud Functions).</div>
              <div>3. Nunca guardar claves privadas (Service Account) en variables <code>VITE_*</code>.</div>
              <div>4. Las fotografías de los usuarios permanecen estrictamente fuera de Firebase Storage y Firestore.</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
