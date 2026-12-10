import { describe, it, expect } from 'vitest';
import { conflictos, seSuperponen } from './cuatrimestre';
import { BloqueClase } from './agenda';

const b = (o: Partial<BloqueClase>): BloqueClase => ({
  id: 'x', materiaId: 'm', materia: 'M', dia: 'Lunes', inicio: '08:00', fin: '10:00', comision: null, cuatrimestre: 'A', ...o,
});

describe('seSuperponen', () => {
  it('detecta horarios que se pisan el mismo día', () => {
    expect(seSuperponen(b({}), b({ inicio: '09:00', fin: '11:00' }))).toBe(true);
  });

  it('no cuenta bloques que solo se tocan en el borde', () => {
    expect(seSuperponen(b({}), b({ inicio: '10:00', fin: '12:00' }))).toBe(false);
  });

  it('un bloque del 1º no choca con uno del 2º, pero el anual choca con ambos', () => {
    expect(seSuperponen(b({ cuatrimestre: '1' }), b({ cuatrimestre: '2' }))).toBe(false);
    expect(seSuperponen(b({ cuatrimestre: 'A' }), b({ cuatrimestre: '2' }))).toBe(true);
  });

  it('días distintos no chocan', () => {
    expect(seSuperponen(b({}), b({ dia: 'Martes' }))).toBe(false);
  });
});

describe('conflictos', () => {
  it('lista cada par que se superpone una sola vez', () => {
    const pares = conflictos([b({ id: '1', materiaId: 'a' }), b({ id: '2', materiaId: 'b', inicio: '09:30' }), b({ id: '3', materiaId: 'c', dia: 'Martes' })]);
    expect(pares.map(([x, y]) => [x.id, y.id])).toEqual([['1', '2']]);
  });

  it('ignora dos bloques de la misma materia', () => {
    expect(conflictos([b({ id: '1', materiaId: 'm' }), b({ id: '2', materiaId: 'm', inicio: '09:00' })])).toEqual([]);
  });
});
