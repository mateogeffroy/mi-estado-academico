'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { supabase } from '../../../src/lib/supabase';
import LogoIcono from '../../../src/components/shell/LogoIcono';
import { ICONOS } from '../../../src/components/shell/navegacion';
import { IconoCheck } from '../../../src/components/ui/IconoCerrar';
import { usePlanesPorFacultad } from '../../../src/lib/catalogo/usePlanesPorFacultad';

const FUNCIONES = [
  { icono: ICONOS.plan, titulo: 'Tu plan de estudios', texto: 'Marcá lo que aprobaste y cursás, y mirá qué materias destrabás.' },
  { icono: ICONOS.horario, titulo: 'Tu semana', texto: 'Horarios por comisión y lo que tenés hoy, de un vistazo.' },
  { icono: ICONOS.examenes, titulo: 'Eventos', texto: 'Parciales, entregas y mesas de final con cuenta regresiva.' },
  { icono: ICONOS.cuatrimestre, titulo: 'Armá tu cuatrimestre', texto: 'Elegí qué cursar y detectá choques de horario antes de anotarte.' },
];

const REQUISITOS = [
  { test: (p: string) => p.length >= 8 && p.length <= 16, label: 'Entre 8 y 16 caracteres' },
  { test: (p: string) => /[A-Z]/.test(p), label: 'Una mayúscula' },
  { test: (p: string) => /[a-z]/.test(p), label: 'Una minúscula' },
  { test: (p: string) => /[0-9]/.test(p), label: 'Un número' },
  { test: (p: string, cp: string) => p === cp && p.length > 0, label: 'Las contraseñas coinciden' },
];

const traducirError = (mensaje: string) => {
  const m = mensaje.toLowerCase();
  if (m.includes('for security purposes')) return `Por seguridad, esperá ${mensaje.match(/\d+/)?.[0] ?? 'unos'} segundos antes de volver a intentarlo.`;
  if (m.includes('invalid login credentials')) return 'El correo o la contraseña son incorrectos.';
  if (m.includes('user already registered')) return 'Este correo ya está registrado.';
  if (m.includes('email not confirmed')) return 'Confirmá tu correo antes de entrar (revisá también SPAM).';
  if (m.includes('rate limit')) return 'Demasiados intentos. Esperá un momento.';
  return mensaje || 'No pudimos procesar la solicitud.';
};

const OjoIcono = ({ abierto }: { abierto: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />
    {!abierto && <path d="M3 3l18 18" />}
  </svg>
);

function CampoClave({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [ver, setVer] = useState(false);
  return (
    <label className="campo">
      <span className="etiqueta">{label}</span>
      <span className="login-clave">
        <input className="ui-field" type={ver ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={autoComplete} required />
        <button type="button" className="ui-icon-btn" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setVer(v => !v)}>
          <OjoIcono abierto={ver} />
        </button>
      </span>
    </label>
  );
}

export default function LoginPage() {
  const planesPorFacultad = usePlanesPorFacultad();
  const router = useRouter();
  const [registro, setRegistro] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const { theme, setTheme } = useTheme();
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const claveValida = REQUISITOS.every(r => r.test(password, confirmacion));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    if (registro && !claveValida) {
      setError('La contraseña no cumple todos los requisitos.');
      return;
    }
    setCargando(true);
    try {
      if (!registro) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/');
      } else {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
        if (error) throw error;
        setAviso('¡Cuenta creada! Revisá tu correo para confirmarla (si no lo ves, mirá en SPAM).');
        setRegistro(false);
        setPassword('');
        setConfirmacion('');
      }
    } catch (err) {
      setError(traducirError((err as Error).message ?? ''));
    } finally {
      setCargando(false);
    }
  };

  const entrarConGoogle = async () => {
    setError('');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/` } });
    if (error) setError(traducirError(error.message));
  };

  const cambiarModo = () => {
    setRegistro(r => !r);
    setError('');
    setAviso('');
  };

  return (
    <main className="login">
      {montado && (
        <button type="button" className="ui-icon-btn login-tema" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>
          {theme === 'dark' ? ICONOS.sol : ICONOS.luna}
        </button>
      )}

      <section className="login-marca">
        <div className="shell-logo login-logo">
          <LogoIcono size={56} />
          <span className="logo shell-logo-texto">
            <span>Mi Estado</span>
            <span className="shell-logo-acento">Académico</span>
          </span>
        </div>
        <p className="login-lema">El copiloto de tu cursada: plan, horarios y eventos en un solo lugar.</p>

        <ul className="login-funciones">
          {FUNCIONES.map(f => (
            <li key={f.titulo}>
              <span className="login-funcion-icono">{f.icono}</span>
              <span><strong>{f.titulo}</strong>{f.texto}</span>
            </li>
          ))}
        </ul>

        <div className="login-carreras">
          {planesPorFacultad?.map(g => (
            <div key={g.id}>
              <span className="etiqueta">{g.titulo}</span>
              <p>{g.planes.map(p => p.nombre).join(' · ')}</p>
            </div>
          ))}
          <p className="login-sub">¿No está tu facultad o tu carrera? Pedila en Instagram, en <a className="ui-link" href="https://www.instagram.com/miestadoacademico.com.ar/" target="_blank" rel="noopener noreferrer">@miestadoacademico.com.ar</a>.</p>
        </div>
      </section>

      <section className="login-acceso">
        <div className="shell-logo login-logo-movil" aria-hidden="true">
          <LogoIcono size={40} />
          <span className="logo shell-logo-texto"><span>Mi Estado</span><span className="shell-logo-acento">Académico</span></span>
        </div>
        <div className="panel login-card">
          <div className="login-card-cabecera">
            <h1>{registro ? 'Creá tu cuenta' : 'Entrá a tu cuenta'}</h1>
            <p className="login-sub">{registro ? 'Es gratis y lleva un minuto.' : 'Seguí tu cursada donde la dejaste.'}</p>
          </div>

          <button type="button" className="boton secundario login-google" onClick={entrarConGoogle}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continuar con Google
          </button>

          <div className="login-separador"><span>o con tu correo</span></div>

          <form className="md-form" onSubmit={enviar}>
            <label className="campo">
              <span className="etiqueta">Correo</span>
              <input className="ui-field" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="alumno@mail.com" autoComplete="email" required />
            </label>
            <CampoClave label="Contraseña" value={password} onChange={setPassword} autoComplete={registro ? 'new-password' : 'current-password'} />
            {registro && (
              <>
                <CampoClave label="Repetí la contraseña" value={confirmacion} onChange={setConfirmacion} autoComplete="new-password" />
                <ul className="login-requisitos">
                  {REQUISITOS.map(r => {
                    const ok = r.test(password, confirmacion);
                    return <li key={r.label} className={ok ? 'ok' : ''}><span className="login-requisito-marca">{ok && <IconoCheck size={11} />}</span>{r.label}</li>;
                  })}
                </ul>
              </>
            )}
            {error && <p role="alert" className="ui-error">{error}</p>}
            {aviso && <p role="status" className="login-aviso">{aviso}</p>}
            <button type="submit" className="boton login-enviar" disabled={cargando || (registro && !claveValida)}>
              {cargando ? 'Un momento…' : registro ? 'Crear cuenta' : 'Entrar'}
            </button>
          </form>

          <p className="login-sub login-cambiar">
            {registro ? '¿Ya tenés cuenta?' : '¿No tenés cuenta?'}{' '}
            <button type="button" className="ui-link" onClick={cambiarModo}>{registro ? 'Entrá' : 'Registrate'}</button>
          </p>
        </div>

        <nav className="login-legales" aria-label="Legales">
          <Link href="/terminos">Términos</Link>
          <Link href="/privacidad">Privacidad</Link>
        </nav>
      </section>
    </main>
  );
}
