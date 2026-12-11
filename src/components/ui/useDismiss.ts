'use client';

import { RefObject, useEffect } from 'react';

// Cierra un popover/panel con clic afuera o Escape.
export function useDismiss(ref: RefObject<HTMLElement | null>, onClose: () => void, activo: boolean): void {
  useEffect(() => {
    if (!activo) return;
    const alClic = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', alClic);
    document.addEventListener('keydown', alTecla);
    return () => {
      document.removeEventListener('mousedown', alClic);
      document.removeEventListener('keydown', alTecla);
    };
  }, [ref, onClose, activo]);
}
