'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import * as Sentry from '@sentry/nextjs';
import { useTheme } from 'next-themes';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import UpdateModal, { UPDATE_VERSION_KEY } from './UpdateModal';
import Avatar from './Avatar';
import { supabase } from '../lib/supabase';
import { feedbackPort } from '../infrastructure/repositorios';
import Sidebar, { Logo } from './shell/Sidebar';
import BottomTabs from './shell/BottomTabs';
import Buscador, { useAtajoBuscar } from './shell/Buscador';
import PantallaCarga from './shell/PantallaCarga';
import { usePlan } from '../context/PlanContext';
import IconoCerrar from './ui/IconoCerrar';
import PanelLateral from './materia/PanelLateral';
import PanelInstalar from './instalar/PanelInstalar';
import { leerSesion } from '../infrastructure/offline/sesion';
import { borrarCopias } from '../infrastructure/offline/copiaLocal';
import { useSinConexion } from './useSinConexion';
import { useInstalar } from './instalar/useInstalar';

const INSTALAR_OFRECIDO = 'instalar_ofrecido';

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
  const { esApp } = useInstalar();
  const [instalarAbierto, setInstalarAbierto] = useState(false);
  const sinConexion = useSinConexion();
  useEffect(() => {
    // Solo en producción: en desarrollo la caché taparía los cambios del código.
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(e => Sentry.captureException(e));
    }
  }, []);
  // La instalación se ofrece sola una única vez, en el navegador, cuando ya
  // hay sesión y no está abierto el aviso de novedades. Después, solo desde
  // el botón «Instalar la app».
  useEffect(() => {
    if (!hasSession || esApp || isUpdateModalOpen || localStorage.getItem(INSTALAR_OFRECIDO)) return;
    const t = setTimeout(() => {
      localStorage.setItem(INSTALAR_OFRECIDO, '1');
      setInstalarAbierto(true);
    }, 1500);
    return () => clearTimeout(t);
  }, [hasSession, esApp, isUpdateModalOpen]);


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
    // getUser va a la red; sin conexión alcanza con el usuario de la sesión guardada.
    const { data } = await supabase.auth.getUser();
    data.user ??= (await leerSesion(supabase))?.user ?? null;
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
        const session = await leerSesion(supabase);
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
    borrarCopias();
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
  const cerrarOpinion = () => { setIsFeedbackModalOpen(false); setFeedbackStatus('idle'); };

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
        isOpen={isUpdateModalOpen && hasSession}
        onClose={() => {
          localStorage.setItem(UPDATE_VERSION_KEY, 'true');
          setIsUpdateModalOpen(false);
        }}
      />

      {sinConexion && hasSession && (
        <div className="aviso-sin-conexion" role="status">Sin conexión: ves lo último que se guardó en este dispositivo. Hasta que vuelva, los cambios no se guardan.</div>
      )}
      {instalarAbierto && <PanelInstalar onCerrar={() => setInstalarAbierto(false)} />}

      {hasSession ? (
        <div className="app-shell">
          <Sidebar cuenta={cuenta} tema={tema} onTema={alternarTema} onOpinion={abrirOpinion} onBuscar={abrirBuscador} onInstalar={esApp ? undefined : () => setInstalarAbierto(true)} />
          <div className="workspace">
            <div className="shell-marca-movil"><Logo /></div>
            {children}
            {pie}
          </div>
          <BottomTabs tema={tema} onTema={alternarTema} onOpinion={abrirOpinion} onSalir={handleLogout} onBuscar={abrirBuscador} onInstalar={esApp ? undefined : () => setInstalarAbierto(true)} />
          <Buscador abierto={buscadorAbierto} onCerrar={() => setBuscadorAbierto(false)} />
        </div>
      ) : (
        <div className="workspace sin-sesion">
          {children}
          {pie}
        </div>
      )}

      {isFeedbackModalOpen && (
        <PanelLateral ariaLabel="Dejanos tu opinión" onCerrar={cerrarOpinion}>
          <div className="md">
            <div className="md-cabecera">
              <h2 className="md-titulo">Dejanos tu opinión</h2>
              <p className="pantalla-sub">¿Encontraste un error, algo te confundió o tenés una idea? Nos ayuda un montón.</p>
            </div>
            <form className="md-form" onSubmit={handleFeedbackSubmit}>
              <label className="campo">
                <span className="etiqueta">Título</span>
                <input name="titulo" className="ui-field" placeholder="Ej: error en correlativas" required disabled={feedbackStatus === 'sending'} />
              </label>
              <label className="campo">
                <span className="etiqueta">Contanos</span>
                <textarea name="descripcion" className="ui-field opinion-texto" placeholder="Qué estabas haciendo, qué pasó o qué te gustaría ver" required disabled={feedbackStatus === 'sending'} />
              </label>
              {feedbackStatus === 'error' && <p role="alert" className="ui-error">No pudimos enviar tu mensaje. Probá de nuevo en un momento.</p>}
              {feedbackStatus === 'success' && <p role="status" className="login-aviso">¡Gracias! Tu mensaje llegó.</p>}
              <div className="md-acciones">
                <button type="submit" className="boton" disabled={feedbackStatus === 'sending' || feedbackStatus === 'success'}>
                  {feedbackStatus === 'sending' ? 'Enviando…' : 'Enviar'}
                </button>
              </div>
            </form>
          </div>
        </PanelLateral>
      )}

    </>
  );
}