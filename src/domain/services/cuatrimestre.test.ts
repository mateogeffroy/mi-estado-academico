import { describe, it, expect } from 'vitest';
import { choquesDe, conflictos, seSuperponen, unirPares } from './cuatrimestre';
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

describe('choquesDe', () => {
  it('dice con qué materia y en qué tramo se pisa la comisión candidata', () => {
    const cand = [b({ id: 'c1', materiaId: 'asi', materia: 'ASI', dia: 'Viernes', inicio: '21:00', fin: '23:30', cuatrimestre: '2' })];
    const elegidos = [
      b({ id: 'e1', materiaId: 'ind', materia: 'Industria 4.0', dia: 'Viernes', inicio: '18:00', fin: '22:30', cuatrimestre: 'A' }),
      b({ id: 'e2', materiaId: 'asi', materia: 'ASI', dia: 'Viernes', inicio: '21:00', fin: '23:30' }),
    ];
    expect(choquesDe(cand, elegidos)).toEqual([{ con: 'Industria 4.0', dia: 'Viernes', inicio: '21:00', fin: '22:30', cuatri: '2' }]);
  });
});

describe('unirPares', () => {
  it('no repite un choque que aparece en los dos cuatrimestres', () => {
    const x = b({ id: 'x', materiaId: 'a' }), y = b({ id: 'y', materiaId: 'b' });
    expect(unirPares([[x, y]], [[y, x]])).toHaveLength(1);
  });
});
