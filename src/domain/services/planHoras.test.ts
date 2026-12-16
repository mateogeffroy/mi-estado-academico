import { describe, it, expect } from 'vitest';
import { horasPorRegularizar } from './planHoras';
import { evaluarCorrelatividades } from './evaluarCorrelatividades';
import { CareerData, Materia } from '../entities/Materia';

const m = (id: string, hours: string, duration: '1' | '2' | 'A', correlCursada: string[] = []) =>
  ({ id, name: id, hours, duration, level: 1, correlCursada, correlAprobada: [] }) as Materia;
const career = (limite?: number) => ({
  careerInfo: { horasSinCorrelativas: limite },
  ALL: [m('A', '6 hs/sem', '1'), m('B', '4 hs/sem', 'A', ['A']), m('C', '4 hs/sem', '2', ['B']), { id: 'E', name: 'E', annualHours: 5 } as Materia],
}) as unknown as CareerData;

describe('plan de horas', () => {
  it('suma horas anuales de lo que falta regularizar: anuales enteras, cuatrimestrales a la mitad, sin electivas ni lo que se está cursando', () => {
    expect(horasPorRegularizar(career(30), {})).toBe(3 + 4 + 2);
    expect(horasPorRegularizar(career(30), { A: 'cursada', B: 'cursando' })).toBe(2);
  });

  it('con menos horas que el límite, nada queda bloqueado por correlativas', () => {
    expect(evaluarCorrelatividades({}, career(30)).C).toBe('available');
    expect(evaluarCorrelatividades({}, career(9)).C).toBe('disabled');
    expect(evaluarCorrelatividades({}, career()).C).toBe('disabled');
  });
});
