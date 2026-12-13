import { describe, it, expect } from 'vitest';
import { proyectarEgreso, ritmoReal } from './proyeccion';

const dic = new Date(2026, 11, 9); // 2º cuatrimestre de 2026

describe('proyectarEgreso', () => {
  it('cuenta el cuatrimestre actual como el primero', () => {
    expect(proyectarEgreso(0, 3, dic)).toEqual({ anio: 2026, cuatri: 2 });
    expect(proyectarEgreso(3, 3, dic)).toEqual({ anio: 2026, cuatri: 2 });
    expect(proyectarEgreso(4, 3, dic)).toEqual({ anio: 2027, cuatri: 1 });
  });

  it('proyecta varios años adelante', () => {
    expect(proyectarEgreso(23, 4, dic)).toEqual({ anio: 2029, cuatri: 1 });
  });

  it('desde el 1º cuatrimestre', () => {
    expect(proyectarEgreso(5, 2, new Date(2026, 3, 1))).toEqual({ anio: 2027, cuatri: 1 });
  });

  it('sin ritmo no hay proyección', () => {
    expect(proyectarEgreso(10, 0, dic)).toBeNull();
  });
});

describe('ritmoReal', () => {
  it('aprobadas del año pasado y el actual por cuatrimestre transcurrido', () => {
    // dic 2026: 2025 completo + 2 cuatrimestres de 2026 = 4
    expect(ritmoReal([2026, 2026, 2025, 2025, 2025, 2024, null], dic)).toBe(5 / 4);
    // abril 2026: 2025 completo + el 1º en curso = 3
    expect(ritmoReal([2026, 2025, 2025], new Date(2026, 3, 1))).toBe(1);
  });
  it('sin años cargados no hay ritmo real', () => {
    expect(ritmoReal([null, undefined, 2020], dic)).toBeNull();
  });
});
