import { describe, it, expect } from 'vitest';
import { proyectarEgreso } from './proyeccion';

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
