'use client';

import { useState, useSyncExternalStore } from 'react';

// Dibujos en los márgenes, como los que se hacen al costado de la hoja. En
// cada visita cambian cuántos hay, dónde, cuánto giran y cómo tiembla el trazo
// (un filtro de ruido con semilla al azar), así nunca quedan iguales.
// Para sumar dibujos, agregalos a public/garabatos/ y a esta lista. 'texto' es
// el nombre de la app escrito con la letra y los colores del logo.
const DIBUJOS = [
  '/garabatos/logo.svg', '/garabatos/bola8.svg', '/garabatos/manzana.svg', '/garabatos/cafe.svg',
  '/garabatos/obelisco.svg', '/garabatos/sol.svg', '/garabatos/mate.svg', '/garabatos/mancha.svg', 'texto',
];

type Garabato = { src: string; lado: 'left' | 'right'; x: number; y: number; giro: number; tam: number; semilla: number };

const azar = (min: number, max: number) => min + Math.random() * (max - min);

function sortear(): Garabato[] {
  const n = Math.round(azar(3, 5));
  // Una franja vertical de la página por dibujo, para que no se amontonen.
  return Array.from({ length: n }, (_, i) => ({
    src: DIBUJOS[Math.floor(Math.random() * DIBUJOS.length)],
    lado: Math.random() < 0.5 ? 'left' : 'right',
    x: azar(1, 5),
    y: ((i + azar(0.15, 0.85)) / n) * 100,
    giro: azar(-28, 28),
    tam: azar(64, 112),
    semilla: Math.floor(azar(1, 999)),
  }));
}

const sinSuscripcion = () => () => {};

export default function Garabatos() {
  // Solo en el navegador: el sorteo no puede quedar fijo en el HTML estático.
  const enNavegador = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const [garabatos] = useState(sortear);
  if (!enNavegador) return null;
  return (
    <div className="lp-garabatos" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        {garabatos.map((g, i) => (
          <filter key={i} id={`lp-temblor-${i}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={g.semilla} />
            <feDisplacementMap in="SourceGraphic" scale="4" />
          </filter>
        ))}
      </svg>
      {garabatos.map((g, i) => g.src === 'texto' ? (
        <span
          key={i}
          className="logo shell-logo-texto lp-garabato-texto"
          style={{ [g.lado]: `${g.x}%`, top: `${g.y}%`, transform: `rotate(${g.giro}deg)`, filter: `url(#lp-temblor-${i})` }}
        >
          <span>Mi Estado</span>
          <span className="shell-logo-acento">Académico</span>
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={g.src}
          alt=""
          width={g.tam}
          height={g.tam}
          style={{ [g.lado]: `${g.x}%`, top: `${g.y}%`, transform: `rotate(${g.giro}deg)`, filter: `url(#lp-temblor-${i})` }}
        />
      ))}
    </div>
  );
}
