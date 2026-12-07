import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, User } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { registerUser, signInUser } from '../../services/authService';
import { getAppConfig } from '../../services/firebaseConfig';
import { useApp } from '../../app/AppContext';

export function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'register' }) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialMode === 'login' ? 'demo@pixelforge.app' : '');
  const [password, setPassword] = useState(initialMode === 'login' ? 'demo1234' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { setUser, notify } = useApp();
  const config = getAppConfig();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result =
        mode === 'register'
          ? await registerUser(name, email, password)
          : await signInUser(email, password);

      if (!result.ok || !result.user) {
        setError(result.error ?? 'No se pudo iniciar sesión.');
        return;
      }

      setUser(result.user);
      notify(
        mode === 'register'
          ? `Cuenta creada correctamente. Bienvenido, ${result.user.name}.`
          : `Sesión iniciada como ${result.user.name}.`,
        'success'
      );
      navigate('/app/dashboard', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <Link to="/">
          <Logo />
        </Link>

        <div className="auth-aside-copy">
          <div className="eyebrow" style={{ color: '#8bd5ff' }}>
            PIXELFORGE STUDIO
          </div>
          <h1>Tu estudio privado para imágenes impecables.</h1>
          <p>
            Accede al optimizador por lotes, conversor a WebP/AVIF, redimensionador, editor visual
            y tu historial local persistente.
          </p>

          <div className="auth-privacy-note">
            <ShieldCheck size={20} />
            <span>
              Tu cuenta administra tus datos de acceso y plan. Todas tus fotografías se procesan
              exclusivamente dentro de tu navegador y nunca se suben a servidores externos.
            </span>
          </div>
        </div>

        <span className="auth-aside-foot">PIXELFORGE STUDIO · PRIVATE IMAGE ENGINE</span>
      </aside>

      <main className="auth-main">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} />
          Volver a la página oficial
        </Link>

        <form className="auth-form-card" onSubmit={handleSubmit}>
          <div className="eyebrow">
            {mode === 'login' ? 'ACCESO DE USUARIOS' : 'NUEVA CUENTA'}
          </div>
          <h2>{mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
          <p>
            {mode === 'login'
              ? 'Continúa donde lo dejaste con tus herramientas y configuraciones favoritas.'
              : 'Regístrate en segundos para abrir tu espacio de trabajo completo.'}
          </p>

          {mode === 'register' && (
            <div className="field">
              <label htmlFor="auth-name">Nombre completo</label>
              <div className="input-with-icon">
                <User size={16} />
                <input
                  id="auth-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre o estudio"
                />
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Correo electrónico</label>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@empresa.com"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="auth-password">Contraseña</label>
            <div className="input-with-icon">
              <LockKeyhole size={16} />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <button className="btn btn-primary btn-full btn-large" type="submit" disabled={submitting}>
            {submitting
              ? 'Verificando…'
              : mode === 'login'
                ? 'Entrar al espacio de trabajo'
                : 'Crear cuenta y entrar'}
            <ArrowRight size={17} />
          </button>

          <div className="auth-switch">
            {mode === 'login' ? '¿Aún no tienes cuenta?' : '¿Ya tienes una cuenta?'}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              {mode === 'login' ? 'Regístrate gratis' : 'Inicia sesión'}
            </button>
          </div>

          {config.backendMode === 'demo' && (
            <div className="demo-banner">
              <b>Entorno de demostración:</b> puedes iniciar sesión con{' '}
              <code>demo@pixelforge.app</code> (cualquier contraseña de 6+ caracteres) o registrar
              una cuenta nueva. La integración real se activa conectando Firebase Authentication.
            </div>
          )}
        </form>

        <div className="auth-bottom-note">
          Al continuar aceptas los términos de servicio y nuestra política de privacidad de cero
          subidas de imágenes.
        </div>
      </main>
    </div>
  );
}
