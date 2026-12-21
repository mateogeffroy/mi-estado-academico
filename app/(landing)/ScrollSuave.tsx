'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

// Scroll suave en toda la landing y el blog; con "reducir movimiento" no se usa.
export default function ScrollSuave() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
