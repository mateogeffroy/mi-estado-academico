'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePlan } from './PlanContext';
import { BloqueClase, construirHorarioSemanal, Dia, nombreLimpio } from '../domain/services/agenda';
import { EventoAcademico } from '../domain/entities/Progreso';
import { getCuatrimestreActual } from '../lib/data/calendario';

// Fecha y hora actuales que se refrescan solas: el "ahora" de la agenda y
// el badge "en clase" no pueden quedar congelados en la hora de carga.
export function useAhora(intervaloMs = 60_000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}

export interface Cursada {
  cursando: ReturnType<typeof usePlan>['careerData']['ALL'];
  horario: Record<Dia, BloqueClase[]>;
  eventos: EventoAcademico[];
  nombreDe: (materiaId: string) => string;
}

// Lo que comparten el inicio, la pantalla Horario, Exámenes y la sidebar:
// las materias en curso, su horario del cuatrimestre y todos los eventos.
export function useCursada(cuatri: '1' | '2' = getCuatrimestreActual()): Cursada {
  const { careerData, materias, detalles } = usePlan();
  const ALL = careerData.ALL;

  return useMemo(() => {
    // Los placeholders de electivas pueden quedar 'cursando' pero no son una
    // materia real con horario (ver calcularEstadisticas).
    // Las cursadas que se recursan cuentan como en curso (horario, inicio, Eventos).
    const cursando = ALL.filter(m => !m.isElectivePlaceholder && (materias[m.id] === 'cursando' || (materias[m.id] === 'cursada' && detalles[m.id]?.recursando)));
    const nombres = new Map(ALL.map(m => [m.id, nombreLimpio(m.name)]));
    return {
      cursando,
      horario: construirHorarioSemanal(cursando, detalles, cuatri),
      eventos: Object.values(detalles ?? {}).flatMap(d => d?.eventos ?? []),
      nombreDe: (id: string) => nombres.get(id) ?? 'Materia',
    };
  }, [ALL, materias, detalles, cuatri]);
}
