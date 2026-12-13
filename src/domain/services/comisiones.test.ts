import { describe, it, expect } from 'vitest';
import { agruparComisiones, carreraDeComision, carreraPropia } from './comisiones';

describe('comisiones por carrera', () => {
  it('reconoce la carrera por la letra', () => {
    expect(carreraDeComision('S10 (Sistemas)')).toBe('Sistemas');
    expect(carreraDeComision('Q11')).toBe('Química');
    expect(carreraDeComision('REQ1')).toBe('Otras');
    expect(carreraPropia('utn-ia-2026')).toBe('Sistemas');
    expect(carreraPropia('unlp-sistemas-2021')).toBeNull();
  });

  it('pone la carrera propia primero', () => {
    const grupos = agruparComisiones([{ id: 'C11' }, { id: 'S10' }, { id: 'Q11' }, { id: 'S11' }], 'Sistemas');
    expect(grupos.map(g => [g.carrera, g.comisiones.length])).toEqual([['Sistemas', 2], ['Civil', 1], ['Química', 1]]);
  });
});
