'use client';

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

type Materia = { id: string; nombre: string; nivel: number };

const ANIOS = [1, 2, 3, 4, 5];
const PASOS = 240;
// Cada materia pasa por cursando y cursada antes de quedar aprobada.
const TRAMO = 0.05;

const estadoDe = (p: number, t: number) =>
  p < t ? 'pendiente' : p < t + TRAMO ? 'cursando' : p < t + 2 * TRAMO ? 'cursada' : 'aprobada';

const LEYENDA = ['aprobada', 'cursada', 'cursando', 'pendiente'] as const;

// El plan se completa a medida que se scrollea la sección (sticky). Lenis
// suaviza el scroll de toda la landing; con "reducir movimiento" no se usa.
export default function Tablero({ materias, titulo }: { materias: Materia[]; titulo: string }) {
  const ref = useRef<HTMLElement>(null);
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lenis = quieto ? null : new Lenis({ autoRaf: true });

    const medir = () => {
      const el = ref.current;
      if (!el) return;
      const { top, height } = el.getBoundingClientRect();
      const recorrido = height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -top / recorrido));
      setPaso(Math.round(p * PASOS));
    };
    medir();
    window.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    return () => {
      window.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
      lenis?.destroy();
    };
  }, []);

  const p = paso / PASOS;
  const umbral = (i: number) => 0.04 + (0.78 * i) / materias.length;
  const estados = materias.map((m, i) => estadoDe(p, umbral(i)));
  const aprobadas = estados.filter((e) => e === 'aprobada').length;
  const completo = aprobadas === materias.length;
  const frente = estados.findIndex((e) => e !== 'aprobada');
  const anio = completo ? null : materias[Math.max(0, frente)].nivel;

  const texto = completo
    ? `Plan completo. ${titulo}.`
    : p < 0.3
      ? 'Marcás lo que aprobaste y lo que estás cursando. Tu plan queda al día en un par de minutos.'
      : p < 0.6
        ? 'Las correlativas se calculan solas: cada final que aprobás destraba lo que sigue.'
        : 'Con tu ritmo, la app proyecta en qué cuatrimestre terminás de cursar.';

  return (
    <section ref={ref} className="lp-recorrido" aria-label="Un plan de estudios completándose">
      <div className="lp-recorrido-fijo">
        <div className="lp-recorrido-texto">
          <p className="lp-anio" aria-live="polite">{anio ? `${anio}º año` : 'Recibido'}</p>
          <p className="lp-recorrido-bajada">{texto}</p>
          <p className="lp-contador">
            <b>{aprobadas}</b> de {materias.length} aprobadas
          </p>
          <ul className="lp-leyenda">
            {LEYENDA.map((e) => <li key={e} className={e}>{e[0].toUpperCase() + e.slice(1)}</li>)}
          </ul>
        </div>
        <div className="lp-plan" data-completo={completo || undefined}>
          {ANIOS.map((n) => (
            <div key={n} className="lp-columna">
              <span className="lp-columna-titulo">{n}º</span>
              {materias.map((m, i) => m.nivel === n && (
                <span key={m.id} className={`lp-materia ${estados[i]}`}>{m.nombre}</span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
