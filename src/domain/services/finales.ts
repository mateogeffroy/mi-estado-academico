import type { DiaInhabil } from '../../lib/data/calendario';
import { fechaISO } from './agenda';

export interface MesaFinal { fecha: string; turno: string }

// Mesas de final del calendario académico de la facultad, desde hoy.
// Solo cuentan los días "Nº Turno Examen Final"; las jornadas que el
// calendario también marca como período de finales no son mesas.
export function mesasDeFinal(calendario: DiaInhabil[], hoy: Date): MesaFinal[] {
  const desde = fechaISO(hoy);
  return calendario
    .filter(d => d.tipo === 'finales' && /turno examen final/i.test(d.motivo) && d.fecha >= desde)
    .map(d => ({ fecha: d.fecha, turno: d.motivo.replace(/\s*examen final/i, '').trim() }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}
