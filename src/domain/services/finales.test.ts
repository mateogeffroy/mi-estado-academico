import { describe, it, expect } from 'vitest';
import { mesasDeFinal } from './finales';
import type { DiaInhabil } from '../../lib/data/calendario';

const cal: DiaInhabil[] = [
  { fecha: '2026-10-13', motivo: '6º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-05-19', motivo: 'Jornada de formación profesional', tipo: 'finales' },
  { fecha: '2026-12-15', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-14', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-25', motivo: 'Navidad', tipo: 'feriado' },
];

describe('mesasDeFinal', () => {
  it('devuelve solo turnos de final desde hoy, ordenados', () => {
    expect(mesasDeFinal(cal, new Date(2026, 11, 9))).toEqual([
      { fecha: '2026-12-14', turno: '7º Turno' },
      { fecha: '2026-12-15', turno: '7º Turno' },
    ]);
  });

  it('incluye la mesa de hoy', () => {
    expect(mesasDeFinal(cal, new Date(2026, 11, 14, 23, 0)).map(m => m.fecha)).toEqual(['2026-12-14', '2026-12-15']);
  });

  it('ignora jornadas y feriados aunque caigan en el período de finales', () => {
    expect(mesasDeFinal(cal, new Date(2026, 0, 1)).map(m => m.fecha)).toEqual(['2026-10-13', '2026-12-14', '2026-12-15']);
  });

  it('sin calendario no hay mesas', () => {
    expect(mesasDeFinal([], new Date(2026, 11, 9))).toEqual([]);
  });
});
