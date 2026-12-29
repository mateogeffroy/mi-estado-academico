import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { aplanar, materiasQuitadas, rearmar } from './editor';

describe('editor de planes', () => {
  it('aplanar y rearmar devuelve el mismo plan, en todos los planes reales', () => {
    for (const f of readdirSync('supabase/catalogo/planes')) {
      const datos = JSON.parse(readFileSync(`supabase/catalogo/planes/${f}`, 'utf8'));
      expect(rearmar(datos.careerInfo, aplanar(datos)), f).toEqual({ ...datos, ELECTIVAS: datos.ELECTIVAS ?? {} });
    }
  });
  it('una fila con electivaNivel va a ELECTIVAS de ese nivel', () => {
    const r = rearmar({ nombre: 'X' } as never, [{ id: 'A', name: 'A' }, { id: 'E', name: 'E', electivaNivel: 4 }]);
    expect(r.SUBJECTS.map(m => m.id)).toEqual(['A']);
    expect(r.ELECTIVAS[4].map(m => m.id)).toEqual(['E']);
  });
  it('lista las materias que se sacaron', () => {
    const plan = (ids: string[]) => ({ careerInfo: {} as never, SUBJECTS: ids.map(id => ({ id, name: id })), ELECTIVAS: {} });
    expect(materiasQuitadas(plan(['A', 'B', 'C']), plan(['A', 'D']))).toEqual(['B', 'C']);
  });
});
