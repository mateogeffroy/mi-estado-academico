import { describe, it, expect } from 'vitest';
import { horasAnuales, horasElectivas } from './electivas';
import { CareerData, Materia } from '../entities/Materia';

const e = (id: string, annualHours: number): Materia => ({ id, name: id, annualHours });
const career = {
  ALL: [{ id: 'REQ4', name: 'Electivas 4', level: 4, isElectivePlaceholder: true, targetHours: 6 }],
  ELECTIVAS: { 4: [e('A', 2), e('B', 3), e('C', 2), e('D', 4)] },
} as unknown as CareerData;

describe('horasElectivas', () => {
  it('separa aprobadas, en curso y borrador', () => {
    expect(horasElectivas(career, { A: 'aprobada', B: 'cursada', C: 'available' }, new Set(['C', 'B']))).toEqual([
      { nivel: 4, objetivo: 6, aprobadas: 2, enCurso: 3, borrador: 2 },
    ]);
  });
});

describe('horasAnuales', () => {
  it('lee horas cátedra anuales: las del plan o las anuales entre paréntesis', () => {
    expect(horasAnuales('5 hs/sem')).toBe(5);
    expect(horasAnuales('6 hs/sem (3 hs anuales)')).toBe(3);
    expect(horasAnuales('3 hs anuales')).toBe(3);
    expect(horasAnuales('200Hrs')).toBeNull();
    expect(horasAnuales(undefined)).toBeNull();
  });
});
