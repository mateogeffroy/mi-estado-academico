'use client';

import { useEffect, useState } from 'react';

// Hora con segundos. Tiene su propio intervalo para que el tic de cada
// segundo re-renderice solo esto y no la pantalla entera.
export default function Reloj() {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="num">{ahora.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>;
}
