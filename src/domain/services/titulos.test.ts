import { describe, it, expect } from 'vitest';
import { faltantes, titulos } from './titulos';
import { dictado } from './dictado';
import { CareerData, Materia } from '../entities/Materia';

const m = (id: string, level: number, extra: Partial<Materia> = {}): Materia => ({ id, name: id, level, correlCursada: [], correlAprobada: [], ...extra });
const E1 = { id: 'E1', name: 'E1', annualHours: 2, comisiones: [{ id: 'x', duration: '2', dias: [] }], correlCursada: [], correlAprobada: [] };
const E2 = { id: 'E2', name: 'E2', annualHours: 2, comisiones: [{ id: 'y', duration: '1', dias: [] }], correlCursada: [], correlAprobada: [] };
const career = {
  careerInfo: { tituloIntermedio: 'Analista', tituloFinal: 'Ingeniero', intermedioHastaNivel: 1 },
  ALL: [
    m('A', 1), m('SEM', 1, { correlAprobada: ['A'] }),
    m('B', 2, { duration: 'A', correlAprobada: ['A'] }), m('C', 2, { duration: '2' }),
    { id: 'REQ2', name: 'Electivas 2', level: 2, isElectivePlaceholder: true, targetHours: 4 },
    E1, E2,
  ],
  ELECTIVAS: { 2: [E1, E2] },
} as unknown as CareerData;

describe('dictado', () => {
  it('usa la duración de la materia o la de sus comisiones', () => {
    expect(dictado(m('x', 1, { duration: 'A' }))).toBe('A');
    expect(dictado(E1 as Materia)).toBe('2');
    expect(dictado(m('x', 1))).toBe('C');
  });
});

describe('faltantes y títulos', () => {
  it('nombra finales pendientes, materias y horas electivas', () => {
    const estados = { A: 'cursada', SEM: 'available', B: 'cursando', C: 'available', E1: 'aprobada' } as const;
    expect(faltantes(career, { ...estados }, 1)).toEqual(['final de A', 'SEM']);
    expect(faltantes(career, { ...estados })).toEqual(['final de A', 'SEM', 'B (cursando)', 'C', '2 hs de electivas de 2º']);
    const cuatro = { ...career, ALL: [...career.ALL, m('D', 2), m('F', 2), m('G', 2)] } as unknown as CareerData;
    expect(faltantes(cuatro, { ...estados, D: 'cursando' })).toContain('2º nivel (5 materias, 2 cursando)');
    expect(titulos(career, { ...estados }).map(t => t.nombre)).toEqual(['Analista', 'Ingeniero']);
  });

  it('marca el título como "solo finales" cuando ya se cursó todo', () => {
    const t = titulos(career, { A: 'cursada', SEM: 'cursada', B: 'cursando', C: 'available' });
    expect(t.map(x => x.soloFinales)).toEqual([true, false]);
  });
});
