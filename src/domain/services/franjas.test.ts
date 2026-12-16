import { describe, it, expect } from 'vitest';
import { ALTO_PLIEGUE, calcularTramos, diaCompleto, escala, pxPorHora } from './franjas';

const h = (a: number, b: number) => ({ inicio: a * 60, fin: b * 60 });

describe('calcularTramos', () => {
  it('sin clases, el día completo', () => {
    expect(calcularTramos([])).toEqual([h(8, 24)]);
  });
  it('todo de noche: una sola franja', () => {
    expect(calcularTramos([h(18, 20), { inicio: 21 * 60, fin: 23 * 60 + 30 }])).toEqual([h(18, 24)]);
  });
  it('mañana y noche: pliega el hueco de 2 h o más', () => {
    expect(calcularTramos([h(8, 12), h(18, 22)])).toEqual([h(8, 12), h(18, 22)]);
  });
  it('un hueco corto no se pliega', () => {
    expect(calcularTramos([h(8, 12), { inicio: 13 * 60 + 30, fin: 15 * 60 }])).toEqual([h(8, 15)]);
  });
  it('el día completo se estira si hay clases antes de las 8', () => {
    expect(diaCompleto([h(7, 9)])).toEqual([h(7, 24)]);
  });
});

describe('escala', () => {
  it('ubica los minutos en cada franja y deja el pliegue entre medio', () => {
    const t = [h(8, 12), h(18, 22)];
    const e = escala(t, 60);
    expect(e.pos(8 * 60)).toBe(0);
    expect(e.pos(12 * 60)).toBe(240);
    expect(e.pos(18 * 60)).toBe(240 + ALTO_PLIEGUE);
    expect(e.pos(15 * 60)).toBeNull();
    expect(e.alto).toBe(480 + ALTO_PLIEGUE);
    expect(e.pliegues).toEqual([{ top: 240, desde: 12 * 60, hasta: 18 * 60 }]);
  });
  it('px por hora con tope', () => {
    expect(pxPorHora([h(8, 13)], 400)).toBe(72);
    expect(pxPorHora([h(18, 24)], 402)).toBe(67);
  });
});
