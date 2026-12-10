'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { CareerData } from '../../domain/entities/Materia';
import { materiasDeLaBarra } from '../../domain/services/materiasDeLaBarra';
import { EstadoMateria, MateriasEstado } from '../../domain/entities/Progreso';
import { nombreLimpio } from '../../domain/services/agenda';

const ETIQUETA_ESTADO: Record<EstadoMateria, string> = {
  aprobada: 'Aprobada',
  cursada: 'Cursada, falta el final',
  cursando: 'Cursando',
  available: 'Disponible para cursar',
  disabled: 'Bloqueada por correlativas',
};

const claseEstado = (e: EstadoMateria) =>
  e === 'aprobada' ? 'aprobada' : e === 'cursada' ? 'cursada' : e === 'cursando' ? 'cursando' : 'pendiente';

interface BarraCarreraProps {
  career: CareerData;
  estados: MateriasEstado;
}

export default function BarraCarrera({ career, estados }: BarraCarreraProps) {
  const router = useRouter();
  const [activa, setActiva] = useState<number | null>(null);
  const lista = materiasDeLaBarra(career, estados);
  const aprobadas = lista.filter(m => estados[m.id] === 'aprobada').length;
  const actual = activa !== null ? lista[activa] : null;

  return (
    <div className="barra-carrera">
      <div className="barra-cabecera">
        <span className="etiqueta">Tu carrera</span>
        <span className="num barra-cuenta">{aprobadas} de {lista.length} aprobadas</span>
      </div>
      <div className="barra" role="list" aria-label="Materias de la carrera" onMouseLeave={() => setActiva(null)}>
        {lista.map((m, i) => {
          const e = estados[m.id] ?? 'disabled';
          return (
            <motion.button
              key={m.id}
              type="button"
              role="listitem"
              className={`barra-seg ${claseEstado(e)}${activa === i ? ' activa' : ''}`}
              aria-label={`${nombreLimpio(m.name)}: ${ETIQUETA_ESTADO[e]}`}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: i * 0.02, duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
              onMouseEnter={() => setActiva(i)}
              onFocus={() => setActiva(i)}
              onBlur={() => setActiva(null)}
              onClick={() => router.push(`/materia/${m.id}`)}
              onKeyDown={ev => {
                if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
                  ev.preventDefault();
                  const sig = (i + (ev.key === 'ArrowRight' ? 1 : -1) + lista.length) % lista.length;
                  (ev.currentTarget.parentElement?.children[sig] as HTMLElement | undefined)?.focus();
                }
              }}
            />
          );
        })}
      </div>
      <p className="barra-linea" aria-live="polite">
        {actual ? (
          <><strong>{nombreLimpio(actual.name)}</strong> · {ETIQUETA_ESTADO[estados[actual.id] ?? 'disabled']}</>
        ) : (
          <span className="barra-ayuda">Pasá por la barra para ver cada materia</span>
        )}
      </p>
    </div>
  );
}
