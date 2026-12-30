'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ReactNode } from 'react';
import { esActiva, ICONOS, SECCIONES, useBadges } from './navegacion';
import LogoIcono from './LogoIcono';

interface SidebarProps {
  cuenta: ReactNode; // avatar + menú de la cuenta (vive en LayoutClient)
  tema: 'dark' | 'light' | undefined;
  onTema: () => void;
  onOpinion: () => void;
  onBuscar?: () => void;
  onInstalar?: () => void; // solo en el navegador, no en la app instalada
}

export function Logo() {
  return (
    <Link href="/" className="shell-logo" aria-label="Mi Estado Académico, inicio">
      <LogoIcono size={42} />
      <span className="logo shell-logo-texto">
        <span>Mi Estado</span>
        <span className="shell-logo-acento">Académico</span>
      </span>
    </Link>
  );
}

export default function Sidebar({ cuenta, tema, onTema, onOpinion, onBuscar, onInstalar }: SidebarProps) {
  const pathname = usePathname();
  const badges = useBadges();

  return (
    <aside className="shell-sidebar">
      <Logo />

      {onBuscar && (
        <button type="button" className="shell-buscar" onClick={onBuscar}>
          {ICONOS.buscar}
          <span>Buscar…</span>
          <kbd className="num">Ctrl K</kbd>
        </button>
      )}

      <nav className="shell-nav" aria-label="Secciones">
        {SECCIONES.map(s => {
          const activa = esActiva(s.href, pathname);
          return (
            <Link key={s.href} href={s.href} className={`shell-nav-item${activa ? ' activa' : ''}`} aria-current={activa ? 'page' : undefined}>
              {s.icono}
              <span className="shell-nav-label">{s.label}</span>
              {s.clave === 'examenes' && badges.examenes && (
                <span className={`shell-badge num${badges.examenes.urgente ? ' urgente' : ''}`}>{badges.examenes.texto}</span>
              )}
              {s.clave === 'horario' && badges.enClase && <span className="shell-punto" aria-label="En clase ahora" />}
            </Link>
          );
        })}
      </nav>

      <div className="shell-pie">
        {onInstalar && (
          <button type="button" className="shell-nav-item" onClick={onInstalar}>
            {ICONOS.instalar}
            <span className="shell-nav-label">Instalar la app</span>
          </button>
        )}
        <button type="button" className="shell-nav-item" onClick={onOpinion}>
          {ICONOS.opinion}
          <span className="shell-nav-label">Dejanos tu opinión</span>
        </button>
        <button type="button" className="shell-nav-item" onClick={onTema} aria-label={tema === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>
          {tema === 'dark' ? ICONOS.sol : ICONOS.luna}
          <span className="shell-nav-label">{tema === 'dark' ? 'Tema claro' : 'Tema oscuro'}</span>
        </button>
        {cuenta}
      </div>
    </aside>
  );
}
