import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LockKeyhole, ShieldAlert, ShieldCheck } from 'lucide-react';
import { AdminLogo } from '../../components/AdminLogo';
import { useAdmin } from '../../app/AdminContext';

export function AdminLoginPage() {
  const [email, setEmail] = useState('superadmin@pixelforge.com');
  const [password, setPassword] = useState('admin1234');
  const [error, setError] = useState('');
  const { login, notify } = useAdmin();
  const navigate = useNavigate();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const result = login(email, password);
    if (!result.ok) {
      setError(result.error ?? 'Acceso denegado.');
      return;
    }
    notify('Sesión administrativa iniciada.', 'success');
    navigate('/dashboard', { replace: true });
  }

  return (
    <div className="admin-login-shell">
      <div className="admin-login-card">
        <AdminLogo darkMark />

        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'var(--accent-indigo-soft)',
            color: 'var(--accent-indigo)',
            display: 'grid',
            placeItems: 'center',
            marginTop: 26,
          }}
        >
          <ShieldCheck size={24} />
        </div>

        <div className="eyebrow" style={{ marginTop: 18 }}>
          ACCESO PRIVADO · CONTROL CENTER
        </div>
        <h1>Centro de administración</h1>
        <p>
          Aplicación independiente para la gestión de usuarios, clientes, campañas publicitarias,
          suscripciones y auditoría de PixelForge Studio.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="adm-email">Correo administrativo</label>
            <input
              id="adm-email"
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="adm-pass">Contraseña</label>
            <input
              id="adm-pass"
              className="input"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="form-error">{error}</div>}

          <button type="submit" className="btn btn-primary btn-full" style={{ height: 42 }}>
            <LockKeyhole size={15} />
            Iniciar sesión administrativa
          </button>
        </form>

        <div className="demo-alert" style={{ marginTop: 18, marginBottom: 0 }}>
          <ShieldAlert size={16} />
          <div>
            <b>Entorno de demostración:</b> prueba roles con{' '}
            <code>superadmin@pixelforge.com</code>, <code>admin@pixelforge.com</code>,{' '}
            <code>moderador@pixelforge.com</code> o <code>soporte@pixelforge.com</code> (cualquier
            contraseña de 6+ caracteres). En producción este acceso se protege con Firebase Auth +
            Custom Claims verificados en servidor.
          </div>
        </div>
      </div>
    </div>
  );
}
