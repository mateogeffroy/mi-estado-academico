'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { esActiva, ICONOS, SECCIONES, useBadges } from './navegacion';
import { useDismiss } from '../ui/useDismiss';

interface BottomTabsProps {
  tema: 'dark' | 'light' | undefined;
  onTema: () => void;
  onOpinion: () => void;
  onSalir: () => void;
  onBuscar?: () => void;
  onInstalar?: () => void;
}

const PRINCIPALES = ['inicio', 'horario', 'examenes', 'plan'];

export default function BottomTabs({ tema, onTema, onOpinion, onSalir, onBuscar, onInstalar }: BottomTabsProps) {
  const pathname = usePathname();
  const badges = useBadges();
  const [mas, setMas] = useState(false);
  const hoja = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setMas(false), []);
  useDismiss(hoja, cerrar, mas);

  const secundarias = SECCIONES.filter(s => !PRINCIPALES.includes(s.clave));
  const masActiva = secundarias.some(s => esActiva(s.href, pathname));

  return (
    <>
      <nav className="shell-tabs" aria-label="Secciones">
        {SECCIONES.filter(s => PRINCIPALES.includes(s.clave)).map(s => {
          const activa = esActiva(s.href, pathname);
          return (
            <Link key={s.href} href={s.href} className={`shell-tab${activa ? ' activa' : ''}`} aria-current={activa ? 'page' : undefined}>
              <span className="shell-tab-icono">
                {s.icono}
                {s.clave === 'examenes' && badges.examenes && <span className={`shell-tab-badge num${badges.examenes.urgente ? ' urgente' : ''}`}>{badges.examenes.texto}</span>}
                {s.clave === 'horario' && badges.enClase && <span className="shell-punto" aria-label="En clase ahora" />}
              </span>
              {s.label}
            </Link>
          );
        })}
        <button type="button" className={`shell-tab${masActiva || mas ? ' activa' : ''}`} onClick={() => setMas(m => !m)} aria-expanded={mas}>
          <span className="shell-tab-icono">{ICONOS.mas}</span>
          Más
        </button>
      </nav>

      <AnimatePresence>
        {mas && (
          <motion.div className="shell-hoja-fondo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <motion.div
              ref={hoja}
              className="shell-hoja"
              role="dialog"
              aria-label="Más opciones"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {onBuscar && (
                <button type="button" className="shell-nav-item" onClick={() => { setMas(false); onBuscar(); }}>{ICONOS.buscar}<span>Buscar</span></button>
              )}
              {secundarias.map(s => (
                <Link key={s.href} href={s.href} onClick={cerrar} className={`shell-nav-item${esActiva(s.href, pathname) ? ' activa' : ''}`}>{s.icono}<span>{s.label}</span></Link>
              ))}
              {onInstalar && (
                <button type="button" className="shell-nav-item" onClick={() => { setMas(false); onInstalar(); }}>{ICONOS.instalar}<span>Instalar la app</span></button>
              )}
              <button type="button" className="shell-nav-item" onClick={onTema}>{tema === 'dark' ? ICONOS.sol : ICONOS.luna}<span>{tema === 'dark' ? 'Tema claro' : 'Tema oscuro'}</span></button>
              <button type="button" className="shell-nav-item" onClick={() => { setMas(false); onOpinion(); }}>{ICONOS.opinion}<span>Dejanos tu opinión</span></button>
              <button type="button" className="shell-nav-item peligro" onClick={onSalir}>{ICONOS.salir}<span>Cerrar sesión</span></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
