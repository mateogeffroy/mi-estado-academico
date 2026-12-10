import { describe, it, expect } from 'vitest';
import { notaNecesaria } from './promocion';

const r = { promedio: 7, minimoParcial: 6 };

describe('notaNecesaria', () => {
  it('sin regla cargada no inventa números', () => {
    expect(notaNecesaria(null, [8, null])).toEqual({ estado: 'sin-regla' });
  });

  it('calcula la nota que falta, nunca por debajo del mínimo por parcial', () => {
    expect(notaNecesaria(r, [8, null])).toEqual({ estado: 'necesita', nota: 6 });
    expect(notaNecesaria(r, [6, null])).toEqual({ estado: 'necesita', nota: 8 });
  });

  it('es imposible si ya hay un parcial bajo el mínimo o haría falta más de 10', () => {
    expect(notaNecesaria(r, [4, null])).toEqual({ estado: 'imposible' });
    expect(notaNecesaria(r, [2, null, null])).toEqual({ estado: 'imposible' });
    expect(notaNecesaria({ promedio: 9, minimoParcial: 6 }, [6, null])).toEqual({ estado: 'imposible' });
  });

  it('con todos los parciales rendidos dice si promociona o no', () => {
    expect(notaNecesaria(r, [7, 8])).toEqual({ estado: 'promociona' });
    expect(notaNecesaria(r, [9, 5])).toEqual({ estado: 'imposible' });
  });

  it('sin parciales cargados pide al menos el promedio', () => {
    expect(notaNecesaria(r, [null, null])).toEqual({ estado: 'necesita', nota: 7 });
  });
});
