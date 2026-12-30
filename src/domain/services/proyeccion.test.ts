import { describe, it, expect } from 'vitest';
import { aprobadasPorAnio, proyectarEgreso, ritmoAnual } from './proyeccion';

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

describe('aprobadasPorAnio', () => {
  it('agrupa por año, rellena años vacíos y promedia solo las notas cargadas', () => {
    const r = aprobadasPorAnio([{ anio: 2024, nota: 6 }, { anio: 2024, nota: 8 }, { anio: 2026, nota: null }, { anio: null, nota: 9 }], dic);
    expect(r).toEqual([
      { anio: 2024, cantidad: 2, promedio: 7 },
      { anio: 2025, cantidad: 0, promedio: null },
      { anio: 2026, cantidad: 1, promedio: null },
    ]);
  });
  it('sin años cargados queda vacío', () => {
    expect(aprobadasPorAnio([{ anio: null }, { anio: 2030 }], dic)).toEqual([]);
  });
});

describe('ritmoAnual', () => {
  it('total sobre los años transcurridos, el actual según el cuatrimestre', () => {
    const anios = aprobadasPorAnio([2024, 2024, 2024, 2025, 2025, 2026].map(anio => ({ anio })), dic);
    expect(ritmoAnual(anios, dic)).toBe(6 / 3); // dic: 2024, 2025 y 2026 entero
    const abril = new Date(2026, 3, 1);
    expect(ritmoAnual(aprobadasPorAnio([2025, 2025, 2026].map(anio => ({ anio })), abril), abril)).toBe(3 / (1 + 4 / 12));
  });
  it('sin aprobadas con año no hay ritmo', () => {
    expect(ritmoAnual([], dic)).toBeNull();
  });
});
