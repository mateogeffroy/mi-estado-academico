'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import LogoIcono from '../../../src/components/shell/LogoIcono';
import { ICONOS } from '../../../src/components/shell/navegacion';

const sinSuscripcion = () => () => {};

// Barra de la landing: se esconde al bajar y vuelve al subir.
export default function Barra({ entrar }: { entrar: string }) {
  const { theme, setTheme } = useTheme();
  // El tema se conoce recién en el navegador.
  const montado = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const [oculta, setOculta] = useState(false);

  useEffect(() => {
    let anterior = window.scrollY;
    const alScrollear = () => {
      const y = window.scrollY;
      if (Math.abs(y - anterior) < 6) return;
      setOculta(y > anterior && y > 80);
      anterior = y;
    };
    window.addEventListener('scroll', alScrollear, { passive: true });
    return () => window.removeEventListener('scroll', alScrollear);
  }, []);

  return (
    <header className="lp-sec lp-barra" data-oculta={oculta || undefined}>
      <Link href="/" className="shell-logo" aria-label="Mi Estado Académico, inicio">
        <LogoIcono size={42} />
        <span className="logo shell-logo-texto">
          <span>Mi Estado</span>
          <span className="shell-logo-acento">Académico</span>
        </span>
      </Link>
      <div className="lp-barra-acciones">
        {montado && (
          <button type="button" className="ui-icon-btn lp-tema" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}>
            {theme === 'dark' ? ICONOS.sol : ICONOS.luna}
          </button>
        )}
        <a href={entrar} className="lp-entrar-chico">Entrar</a>
      </div>
    </header>
  );
}
