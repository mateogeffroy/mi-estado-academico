import { describe, it, expect } from 'vitest';
import { armarRoadmap } from './roadmap';
import { CareerData, Materia } from '../entities/Materia';

const m = (id: string, level: number, extra: Partial<Materia> = {}): Materia => ({ id, name: id, level, correlCursada: [], correlAprobada: [], duration: '1', ...extra });
// A (1C) -> B (2C) -> C (1C): cadena crítica. D (1C) no destraba nada.
const career = {
  careerInfo: { tituloFinal: 'T' },
  ALL: [m('A', 1), m('B', 1, { duration: '2', correlCursada: ['A'] }), m('C', 2, { correlCursada: ['B'] }), m('D', 1), m('F', 1)],
} as unknown as CareerData;

describe('armarRoadmap', () => {
  it('prioriza lo que mueve la fecha y deja flexible lo que no', () => {
    const r = armarRoadmap(career, { A: 'available', B: 'disabled', C: 'disabled', D: 'available', F: 'cursada' }, [], { anio: 2027, cuatri: 1 }, 5);
    const p = Object.fromEntries(r.cursadas.map(i => [i.materia.id, i.prioridad]));
    expect(r.sim.final).toEqual({ anio: 2028, cuatri: 1 });
    expect(p).toMatchObject({ A: 1, B: 1, C: 1, D: 3 });
    expect(r.finales.map(f => [f.materia.id, f.prioridad])).toEqual([['F', 3]]);
  });
});
