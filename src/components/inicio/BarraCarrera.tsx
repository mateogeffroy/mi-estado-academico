'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { CareerData } from '../../domain/entities/Materia';
import { segmentosDeLaBarra } from '../../domain/services/materiasDeLaBarra';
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
  const segmentos = segmentosDeLaBarra(career, estados);
  const materias = segmentos.flatMap(s => (s.tipo === 'materia' ? [s.materia] : []));
  const aprobadas = materias.filter(m => estados[m.id] === 'aprobada').length;
  const actual = activa !== null ? segmentos[activa] : null;

  const linea = () => {
    if (actual?.tipo === 'materia') {
      return <><strong>{nombreLimpio(actual.materia.name)}</strong> · {ETIQUETA_ESTADO[estados[actual.materia.id] ?? 'disabled']}</>;
    }
    if (actual?.tipo === 'horas') {
      return <><strong>Electivas de {actual.nivel}° nivel</strong> · {actual.hechas} de {actual.objetivo} hs anuales</>;
    }
    return <span className="barra-ayuda">Pasá por la barra para ver cada materia</span>;
  };

  // Las flechas recorren solo lo que se puede enfocar (materias y horas).
  const mover = (ev: React.KeyboardEvent<HTMLButtonElement>) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    ev.preventDefault();
    const botones = Array.from(ev.currentTarget.parentElement?.querySelectorAll('button') ?? []);
    const i = botones.indexOf(ev.currentTarget);
    botones[(i + (ev.key === 'ArrowRight' ? 1 : -1) + botones.length) % botones.length]?.focus();
  };

  return (
    <div className="barra-carrera">
      <div className="barra-cabecera">
        <span className="etiqueta">Tu carrera</span>
        <span className="num barra-cuenta">{aprobadas} de {materias.length} aprobadas</span>
      </div>
      <div className="barra" role="list" aria-label="Materias de la carrera" onMouseLeave={() => setActiva(null)}>
        {segmentos.map((s, i) => {
          if (s.tipo === 'nivel') {
            return <span key={`n${s.nivel}`} className="barra-nivel num" role="presentation" data-nivel={s.nivel || ''} />;
          }
          const comunes = {
            type: 'button' as const,
            role: 'listitem',
            initial: { scaleY: 0 },
            animate: { scaleY: 1 },
            transition: { delay: i * 0.02, duration: 0.25, ease: [0.2, 0.7, 0.2, 1] as const },
            onMouseEnter: () => setActiva(i),
            onFocus: () => setActiva(i),
            onBlur: () => setActiva(null),
            onKeyDown: mover,
          };
          if (s.tipo === 'horas') {
            return (
              <motion.button
                key={`h${s.nivel}`}
                {...comunes}
                className={`barra-horas num ${s.estado}${activa === i ? ' activa' : ''}`}
                aria-label={`Electivas de ${s.nivel}° nivel: ${s.hechas} de ${s.objetivo} horas`}
                onClick={() => router.push('/plan')}
              >
                {s.hechas}/{s.objetivo}
              </motion.button>
            );
          }
          const e = estados[s.materia.id] ?? 'disabled';
          return (
            <motion.button
              key={s.materia.id}
              {...comunes}
              className={`barra-seg ${claseEstado(e)}${activa === i ? ' activa' : ''}`}
              aria-label={`${nombreLimpio(s.materia.name)}: ${ETIQUETA_ESTADO[e]}`}
              onClick={() => router.push(`/materia/${s.materia.id}`)}
            />
          );
        })}
      </div>
      <p className="barra-linea" aria-live="polite">{linea()}</p>
    </div>
  );
}
