import { describe, expect, it } from 'vitest';
import { CareerData, Materia } from '../entities/Materia';
import { segmentosDeLaBarra, SegmentoBarra } from './materiasDeLaBarra';

const m = (id: string, level?: number, extra: Partial<Materia> = {}): Materia => ({ id, name: id, level, ...extra });

const SUBJECTS = [m('A1', 1), m('A2', 1), m('B1', 2), m('REQ2', 2, { isElectivePlaceholder: true, targetHours: 4 }), m('C1', 3)];
const ELECTIVAS = { 2: [m('E2a', undefined, { annualHours: 2 }), m('E2b', undefined, { annualHours: 2 })], 3: [m('E3a')] };
const career = {
  SUBJECTS,
  ELECTIVAS,
  ALL: [...SUBJECTS, ...ELECTIVAS[2], ...ELECTIVAS[3], m('X')],
} as unknown as CareerData;

const resumen = (s: SegmentoBarra) =>
  s.tipo === 'nivel' ? `|${s.nivel}` : s.tipo === 'horas' ? `${s.hechas}/${s.objetivo}:${s.estado}` : s.materia.id;

describe('segmentosDeLaBarra', () => {
  it('divide por nivel, pone el bloque de horas y después las electivas elegidas', () => {
    const segs = segmentosDeLaBarra(career, { E2b: 'cursando', E3a: 'aprobada', E2a: 'available', X: 'cursada' });
    expect(segs.map(resumen)).toEqual(['|1', 'A1', 'A2', '|2', 'B1', '2/4:parcial', 'E2b', '|3', 'C1', 'E3a', 'X']);
  });

  it('el bloque de horas queda vacío sin electivas y completo al aprobar las horas pedidas', () => {
    expect(segmentosDeLaBarra(career, {}).map(resumen)).toEqual(['|1', 'A1', 'A2', '|2', 'B1', '0/4:vacio', '|3', 'C1']);
    const completo = segmentosDeLaBarra(career, { E2a: 'aprobada', E2b: 'aprobada' }).find(s => s.tipo === 'horas');
    expect(completo).toMatchObject({ hechas: 4, estado: 'completo' });
  });
});
