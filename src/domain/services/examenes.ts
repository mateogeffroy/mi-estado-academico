import { EventoAcademico } from '../entities/Progreso';
import { esExamen } from './eventos';
import { parseFechaLocal } from './agenda';

export interface ExamenProximo {
  evento: EventoAcademico;
  materia: string;
  dias: number;
}

const inicioDelDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Días de calendario entre hoy y la fecha (0 = hoy). Round y no floor: un
// cambio de horario de verano deja días de 23 o 25 horas.
export function diasHasta(fecha: string, hoy: Date): number {
  return Math.round((parseFechaLocal(fecha).getTime() - inicioDelDia(hoy).getTime()) / 86_400_000);
}

export function proximosExamenes(
  eventos: EventoAcademico[],
  nombreDe: (materiaId: string) => string,
  hoy: Date
): ExamenProximo[] {
  return eventos
    .filter(e => esExamen(e.tipo))
    .map(e => ({ evento: e, materia: nombreDe(e.materiaId), dias: diasHasta(e.fecha, hoy) }))
    .filter(e => e.dias >= 0)
    .sort((a, b) => a.dias - b.dias || (a.evento.hora ?? '99').localeCompare(b.evento.hora ?? '99'));
}
