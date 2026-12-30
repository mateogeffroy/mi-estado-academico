import { describe, it, expect } from 'vitest';
import { armarCareerData } from './armar';

describe('armarCareerData', () => {
  it('suma las electivas de todos los niveles a ALL y busca por código', () => {
    const m = (id: string) => ({ id, name: id, level: 1 });
    const c = armarCareerData({
      careerInfo: { id: 'x', universidad: '', nombre: 'X', plan: '', tituloIntermedio: '', tituloFinal: '', creditosTotales: 0 },
      SUBJECTS: [m('A')],
      ELECTIVAS: { 3: [m('E3')], 5: [m('E5')] },
    });
    expect(c.ALL.map(x => x.id)).toEqual(['A', 'E3', 'E5']);
    expect(c.getSubjectById('E5')?.id).toBe('E5');
    expect(c.getSubjectById('nada')).toBeUndefined();
  });
});
