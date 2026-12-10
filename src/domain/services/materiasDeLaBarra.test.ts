import { describe, expect, it } from 'vitest';
import { CareerData, Materia } from '../entities/Materia';
import { materiasDeLaBarra } from './materiasDeLaBarra';

const m = (id: string, level?: number, extra: Partial<Materia> = {}): Materia => ({ id, name: id, level, ...extra });

const SUBJECTS = [m('A1', 1), m('A2', 1), m('B1', 2), m('REQ2', 2, { isElectivePlaceholder: true }), m('C1', 3)];
const ELECTIVAS = { 2: [m('E2a'), m('E2b')], 3: [m('E3a')] };
const career = {
  SUBJECTS,
  ELECTIVAS,
  ALL: [...SUBJECTS, ...ELECTIVAS[2], ...ELECTIVAS[3], m('X')],
} as unknown as CareerData;

describe('materiasDeLaBarra', () => {
  it('saca las electivas sin elegir y pone las elegidas al final de su nivel', () => {
    const ids = materiasDeLaBarra(career, { E2b: 'cursando', E3a: 'aprobada', E2a: 'available', X: 'cursada' }).map(x => x.id);
    expect(ids).toEqual(['A1', 'A2', 'B1', 'E2b', 'C1', 'E3a', 'X']);
  });

  it('sin electivas elegidas quedan solo las obligatorias', () => {
    expect(materiasDeLaBarra(career, {}).map(x => x.id)).toEqual(['A1', 'A2', 'B1', 'C1']);
  });
});
