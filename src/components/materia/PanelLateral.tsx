'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import IconoCerrar from '../ui/IconoCerrar';

// Modal centrado que se abre encima de la vista actual; su alto lo da el
// contenido (si no entra, scrollea el fondo, sin barra visible). Desde una ruta interceptada,
// cerrar = volver atrás, así la vista de fondo queda donde estaba; si no es
// una ruta, se pasa onCerrar.
export default function PanelLateral({ children, ariaLabel, onCerrar }: { children: React.ReactNode; ariaLabel: string; onCerrar?: () => void }) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);
  // En un ref: si onCerrar cambia en cada render, el efecto de abajo no se
  // vuelve a correr (y no le roba el foco a lo que se esté escribiendo).
  const alCerrar = useRef(onCerrar);
  useEffect(() => { alCerrar.current = onCerrar; });
  const cerrar = useCallback(() => (alCerrar.current ? alCerrar.current() : router.back()), [router]);

  useEffect(() => {
    panel.current?.focus();
    const alTecla = (e: KeyboardEvent) => {
      // Si hay un popover o modal abierto adentro, Escape lo cierra a él primero.
      // Con modales apilados (nota sobre materia), solo cierra el de arriba.
      const abiertos = document.querySelectorAll('.panel-lateral');
      if (abiertos[abiertos.length - 1] !== panel.current) return;
      if (e.key === 'Escape' && !document.querySelector('.ui-popover, .modal-overlay, .confirm-overlay')) cerrar();
    };
    document.addEventListener('keydown', alTecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alTecla);
      document.body.style.overflow = overflow;
    };
  }, [cerrar]);

  // En un portal al body: abierto desde adentro de otro modal (agregar evento
  // sobre la materia) no queda atrapado en la caja ni en la animación del de abajo.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <motion.div className="panel-lateral-fondo" onMouseDown={e => e.target === e.currentTarget && cerrar()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
      <motion.div
        ref={panel}
        className="panel-lateral"
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        initial={{ y: 12, scale: 0.98, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <button type="button" className="ui-icon-btn panel-lateral-cerrar" aria-label="Cerrar" onClick={cerrar}><IconoCerrar /></button>
        {children}
      </motion.div>
    </motion.div>,
    document.body
  );
}
