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

// Cuenta exacta hasta la hora del examen: "2d 05:12:08" o "05:12:08".
// null si no tiene hora o ya empezó: ahí se muestra solo el día.
export function tiempoRestante(fecha: string, hora: string | null, ahora: Date): string | null {
  if (!hora) return null;
  const [h, m] = hora.split(':').map(Number);
  const objetivo = parseFechaLocal(fecha);
  objetivo.setHours(h, m);
  let s = Math.floor((objetivo.getTime() - ahora.getTime()) / 1000);
  if (s <= 0) return null;
  const d = Math.floor(s / 86_400);
  s %= 86_400;
  const dos = (n: number) => String(n).padStart(2, '0');
  const hms = `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
  return d ? `${d}d ${hms}` : hms;
}
