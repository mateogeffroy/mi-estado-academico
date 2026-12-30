import { Materia } from '../entities/Materia';

// Cuándo se dicta: la duración de la materia o, si no tiene, la de sus comisiones.
// '1' / '2' = solo ese cuatrimestre, 'A' = anual (arranca en el 1º), 'C' = cualquiera.
export function dictado(m: Materia): '1' | '2' | 'A' | 'C' {
  if (m.duration === '1' || m.duration === '2' || m.duration === 'A') return m.duration;
  const ds = new Set((m.comisiones ?? []).map(c => c.duration ?? 'C'));
  if (ds.size === 1) {
    const [d] = ds;
    if (d === '1' || d === '2' || d === 'A') return d;
  }
  return 'C';
}
