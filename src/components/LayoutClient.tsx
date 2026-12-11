'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import * as Sentry from '@sentry/nextjs';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import UpdateModal, { UPDATE_VERSION_KEY } from './UpdateModal';
import Modal from './Modal';
import Avatar from './Avatar';
import { supabase } from '../lib/supabase';
import { feedbackPort } from '../infrastructure/repositorios';
import Sidebar from './shell/Sidebar';
import BottomTabs from './shell/BottomTabs';
import Buscador, { useAtajoBuscar } from './shell/Buscador';
import PantallaCarga from './shell/PantallaCarga';
import { usePlan } from '../context/PlanContext';
import IconoCerrar from './ui/IconoCerrar';

const esRutaPublica = (path: string) =>
  path === '/login' ||
  path === '/onboarding' ||
  path.startsWith('/terminos') ||
  path.startsWith('/privacidad');

export default function LayoutClient({ children }: { children: React.ReactNode }) {
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);

  // Estado para el modal de Feedback
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState({ name: '', email: '', avatarUrl: '', initials: '' });
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false); 

  const pathname = usePathname();
  const { loading: cargandoDatos, error: errorGuardado, limpiarError } = usePlan();
  const router = useRouter(); 
  const [buscadorAbierto, setBuscadorAbierto] = useState(false);
  const abrirBuscador = useCallback(() => setBuscadorAbierto(true), []);
  useAtajoBuscar(abrirBuscador);


  useEffect(() => {
    setIsProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    setMounted(true);
    // Mostrar modal de actualización si el usuario no lo vio aún
    const alreadySeen = localStorage.getItem(UPDATE_VERSION_KEY);
    if (!alreadySeen) {
      setIsUpdateModalOpen(true);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchUserData = async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      const fullName = data.user.user_metadata?.full_name || data.user.email || 'Usuario';
      const avatarUrl = data.user.user_metadata?.avatar_url || '';
      const nameParts = fullName.trim().split(/\s+/);
      let initials = '';
      if (nameParts.length === 1) {
        initials = nameParts[0].substring(0, 2).toUpperCase();
      } else {
        // Agarra hasta 3 iniciales para que queden completas
        initials = nameParts.slice(0, 3).map((word: string) => word[0]).join('').toUpperCase();
      }

      setUserProfile({ name: fullName, email: data.user.email || '', avatarUrl, initials });
    }
  };

  useEffect(() => {
    let isMounted = true; 

    const checkAccess = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!isMounted) return;

        setHasSession(!!session);
        const isPublicRoute = esRutaPublica(pathname);

        if (!session) {
          if (!isPublicRoute) {
            router.replace('/login');
          } else {
            setIsChecking(false); 
          }
        } else {
          fetchUserData(); 
          if (pathname === '/login') {
            router.replace('/');
          } else {
            setIsChecking(false);
          }
        }
      } catch (error) {
        Sentry.captureException(error);
        if (isMounted) setIsChecking(false);
      }
    };

    checkAccess();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION' && isMounted) {
        setHasSession(!!session);
        const isPublicRoute = esRutaPublica(pathname);

        if (!session && !isPublicRoute) {
           router.replace('/login');
        } else if (session && pathname === '/login') {
           fetchUserData();
           router.replace('/');
        } else {
           if (session) fetchUserData();
           setIsChecking(false);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  // Una sola pantalla de carga para la sesión y los datos: la app se dibuja
  // cuando tiene todo. Las rutas públicas no esperan los datos del plan.
  if (isChecking || (cargandoDatos && !esRutaPublica(pathname))) return <PantallaCarga />;

  if (pathname === '/login' || pathname === '/onboarding') return <>{children}</>;

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  const handleFeedbackSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const titulo = formData.get('titulo') as string;
    const descripcion = formData.get('descripcion') as string;

    setFeedbackStatus('sending');
    try {
      await feedbackPort.enviar({
        titulo,
        descripcion,
        userName: userProfile.name || 'Usuario',
        userEmail: userProfile.email || 'sin-email@desconocido.com',
      });

      setFeedbackStatus('success');
      form.reset();
      setTimeout(() => {
        setIsFeedbackModalOpen(false);
        setFeedbackStatus('idle');
      }, 1500);
    } catch {
      setFeedbackStatus('error');
    }
  };

  const tema = mounted ? (theme as 'dark' | 'light') : undefined;
  const alternarTema = () => setTheme(theme === 'dark' ? 'light' : 'dark');
  const abrirOpinion = () => setIsFeedbackModalOpen(true);

  const cuenta = (
    <div className="shell-cuenta" ref={profileMenuRef}>
      <button
        type="button"
        onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
        className="shell-cuenta-btn"
        aria-expanded={isProfileMenuOpen}
        aria-label="Tu cuenta"
      >
        <Avatar name={userProfile.name || 'Usuario'} src={userProfile.avatarUrl} size="sm" />
        <span className="shell-cuenta-nombre">{userProfile.name || 'Tu cuenta'}</span>
      </button>
      {isProfileMenuOpen && (
        <div className="ui-popover shell-cuenta-menu">
          <Link href="/perfil" className="shell-nav-item">Mi perfil</Link>
          <button type="button" onClick={handleLogout} className="shell-nav-item peligro">Cerrar sesión</button>
        </div>
      )}
    </div>
  );

  const pie = (
    <footer className="shell-footer">
      <span>© {new Date().getFullYear()} Mateo Geffroy · Mi Estado Académico</span>
      <nav aria-label="Legales">
        <Link href="/terminos">Términos</Link>
        <Link href="/privacidad">Privacidad</Link>
        <Link href="https://cafecito.app/mateogeffroy" target="_blank" rel="noopener noreferrer">Invitame un cafecito</Link>
      </nav>
    </footer>
  );

  return (
    <>
      {/* Un guardado que falla en el contexto no le llega a la pantalla que lo
          pidió: se avisa acá, para que no parezca que se guardó. */}
      {errorGuardado && (
        <div className="aviso-error" role="alert">
          <span>No se pudo guardar el último cambio: {errorGuardado}</span>
          <button type="button" className="ui-icon-btn" aria-label="Cerrar aviso" onClick={limpiarError}><IconoCerrar /></button>
        </div>
      )}
      <UpdateModal
        isOpen={isUpdateModalOpen}
        onClose={() => {
          localStorage.setItem(UPDATE_VERSION_KEY, 'true');
          setIsUpdateModalOpen(false);
        }}
      />

      {hasSession ? (
        <div className="app-shell">
          <Sidebar cuenta={cuenta} tema={tema} onTema={alternarTema} onOpinion={abrirOpinion} onBuscar={abrirBuscador} />
          <div className="workspace">
            {children}
            {pie}
          </div>
          <BottomTabs tema={tema} onTema={alternarTema} onOpinion={abrirOpinion} onSalir={handleLogout} onBuscar={abrirBuscador} />
          <Buscador abierto={buscadorAbierto} onCerrar={() => setBuscadorAbierto(false)} />
        </div>
      ) : (
        <div className="workspace sin-sesion">
          {children}
          {pie}
        </div>
      )}

      <Modal
        isOpen={isFeedbackModalOpen}
        onClose={() => { setIsFeedbackModalOpen(false); setFeedbackStatus('idle'); }}
        overlayClassName="feedback-modal-overlay"
        className="feedback-modal"
        ariaLabel="Dejanos tu opinión"
      >
            <button
              onClick={() => { setIsFeedbackModalOpen(false); setFeedbackStatus('idle'); }}
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: 'var(--muted)', fontSize: '1.2rem', cursor: 'pointer', padding: '4px' }}
            >
              <IconoCerrar />
            </button>

            <div>
              <h2 style={{ color: 'var(--text-strong)', margin: '0 0 8px 0', fontSize: '1.4rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--cursando)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                Dejanos tu opinión
              </h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
                ¿Encontraste un error, algo te pareció confuso o tenés alguna sugerencia? Tu crítica nos ayuda un montón a mejorar.
              </p>
            </div>

            <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Título Breve</label>
                <input type="text" name="titulo" className="feedback-input" placeholder="Ej: Error en correlativas / Sugerencia visual" required disabled={feedbackStatus === 'sending'} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Desarrollo de la crítica</label>
                <textarea name="descripcion" className="feedback-textarea" placeholder="Explicá detalladamente tu observación, qué estabas haciendo o qué te gustaría ver..." required disabled={feedbackStatus === 'sending'}></textarea>
              </div>

              {feedbackStatus === 'error' && (
                <p style={{ color: 'var(--danger)', fontSize: '0.85rem', margin: 0 }}>
                  No pudimos enviar tu mensaje. Probá de nuevo en un momento.
                </p>
              )}
              {feedbackStatus === 'success' && (
                <p style={{ color: 'var(--aprobada)', fontSize: '0.85rem', margin: 0, fontWeight: 'bold' }}>
                  ¡Gracias! Tu mensaje se envió correctamente.
                </p>
              )}

              <button type="submit" className="btn-primary" style={{ padding: '14px', fontSize: '1rem', marginTop: '10px', opacity: feedbackStatus === 'sending' ? 0.7 : 1 }} disabled={feedbackStatus === 'sending' || feedbackStatus === 'success'}>
                {feedbackStatus === 'sending' ? 'Enviando...' : feedbackStatus === 'success' ? 'Enviado ✓' : 'Enviar mensaje'}
              </button>
            </form>
      </Modal>

    </>
  );
}