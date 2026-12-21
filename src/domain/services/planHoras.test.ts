import { describe, it, expect } from 'vitest';
import { horasPorCursar, umbralPlanHoras } from './planHoras';
import { evaluarCorrelatividades } from './evaluarCorrelatividades';
import { CareerData, Materia } from '../entities/Materia';

const m = (id: string, hours: string, level: number, correlCursada: string[] = []) =>
  ({ id, name: id, hours, level, correlCursada, correlAprobada: [] }) as Materia;
const E1 = { id: 'E1', name: 'E1', annualHours: 3 } as Materia;
const career = (activa = true) => ({
  careerInfo: { sinCorrelativasPorHoras: activa },
  ALL: [m('A', '6 hs/sem', 1), m('B', '4 hs/sem', 2, ['A']), m('C', '4 hs/sem', 2, ['B']), { id: 'P2', name: 'P2', level: 2, isElectivePlaceholder: true, targetHours: 5 } as Materia, E1],
  ELECTIVAS: { 2: [E1] },
}) as unknown as CareerData;

describe('plan de horas', () => {
  it('el umbral son las horas del último nivel con sus electivas', () => {
    expect(umbralPlanHoras(career())).toBe(4 + 4 + 5);
    expect(umbralPlanHoras(career(false))).toBeNull();
  });

  it('cuenta lo que falta regularizar (cursando incluidas) y horas electivas sin cubrir', () => {
    expect(horasPorCursar(career(), {})).toBe(6 + 4 + 4 + 5);
    expect(horasPorCursar(career(), { A: 'cursada', B: 'cursando', E1: 'cursada' })).toBe(4 + 4 + 2);
  });

  it('con lo que falta igual o por debajo del umbral no rige ninguna correlatividad', () => {
    expect(evaluarCorrelatividades({ A: 'cursada', E1: 'cursada' }, career()).C).toBe('available');
    expect(evaluarCorrelatividades({ A: 'cursada' }, career()).C).toBe('available'); // 13 <= 13
    expect(evaluarCorrelatividades({}, career()).C).toBe('disabled'); // 19 > 13
    expect(evaluarCorrelatividades({ A: 'cursada' }, career(false)).C).toBe('disabled');
  });
});
