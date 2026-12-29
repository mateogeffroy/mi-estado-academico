'use client';

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

type Materia = { id: string; nombre: string; nivel: number };

const ANIOS = [1, 2, 3, 4, 5];
// Un ciclo: el plan se llena en LLENADO ms, queda completo QUIETO ms y vuelve a empezar.
const LLENADO = 6000;
const QUIETO = 1800;
// Cada materia pasa por cursando y cursada antes de quedar aprobada.
const TRAMO = 0.05;

const estadoDe = (p: number, t: number) =>
  p < t ? 'pendiente' : p < t + TRAMO ? 'cursando' : p < t + 2 * TRAMO ? 'cursada' : 'aprobada';

const LEYENDA = ['aprobada', 'cursada', 'cursando', 'pendiente'] as const;

// El plan se completa solo, en loop, mientras está en pantalla. Con "reducir
// movimiento" queda quieto a mitad de carrera. Lenis suaviza el scroll de la landing.
export default function Tablero({ materias, titulo }: { materias: Materia[]; titulo: string }) {
  const ref = useRef<HTMLElement>(null);
  const [p, setP] = useState(0.6);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true });
    let frame = 0;
    let visible = false;
    let inicio = performance.now();
    const paso = (t: number) => {
      const ciclo = (t - inicio) % (LLENADO + QUIETO);
      setP(Math.min(1, ciclo / LLENADO));
      frame = requestAnimationFrame(paso);
    };
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) { inicio = performance.now(); frame = requestAnimationFrame(paso); }
      if (!e.isIntersecting) cancelAnimationFrame(frame);
      visible = e.isIntersecting;
    });
    if (ref.current) obs.observe(ref.current);
    return () => { obs.disconnect(); cancelAnimationFrame(frame); lenis.destroy(); };
  }, []);

  const umbral = (i: number) => 0.02 + (0.85 * i) / materias.length;
  const estados = materias.map((m, i) => estadoDe(p, umbral(i)));
  const aprobadas = estados.filter((e) => e === 'aprobada').length;
  const completo = aprobadas === materias.length;
  const frente = estados.findIndex((e) => e !== 'aprobada');
  const anio = completo ? null : materias[Math.max(0, frente)].nivel;

  return (
    <section ref={ref} className="lp-sec lp-recorrido" aria-label="Un plan de estudios completándose">
      <div className="lp-recorrido-texto">
        <p className="lp-anio">{anio ? `${anio}º año` : 'Recibido'}</p>
        <p className="lp-recorrido-bajada">
          {completo ? `Plan completo. ${titulo}.` : 'Cada final que aprobás destraba lo que sigue. Las correlativas se calculan solas.'}
        </p>
        <p className="lp-contador"><b>{aprobadas}</b> de {materias.length} aprobadas</p>
        <ul className="lp-leyenda">
          {LEYENDA.map((e) => <li key={e} className={e}>{e[0].toUpperCase() + e.slice(1)}</li>)}
        </ul>
      </div>
      <div className="lp-plan" data-completo={completo || undefined} aria-hidden="true">
        {ANIOS.map((n) => (
          <div key={n} className="lp-columna">
            <span className="lp-columna-titulo">{n}º</span>
            {materias.map((m, i) => m.nivel === n && (
              <span key={m.id} className={`lp-materia ${estados[i]}`}>{m.nombre}</span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
