import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buscarFacultades } from './buscarFacultades';
import { Indice } from './tipos';

const inst = JSON.parse(readFileSync('supabase/catalogo/instituciones.json', 'utf8'));
const indice: Indice = { ...inst, planes: inst.planes.map((p: object) => ({ ...p, version: 'v' })) };
const ids = (texto: string) => buscarFacultades(texto, indice).map(f => f.id);

describe('buscarFacultades', () => {
  it('encuentra la FRLP por sigla, ciudad, apodo o nombre', () => {
    for (const t of ['utn la plata', 'FRLP', '  regional  ', 'Facultad Regional La Plata']) expect(ids(t)).toEqual(['utn-frlp']);
  });
  it('acepta artículos, guiones y comas', () => {
    for (const t of ['UTN Facultad Regional de La Plata', 'UTN-FRLP', 'utn, la plata']) expect(ids(t)).toEqual(['utn-frlp']);
  });
  it('ignora tildes, mayúsculas y el orden de las palabras', () => {
    expect(ids('informática unlp')).toContain('unlp-informatica');
    expect(ids('unlp informatica')).toContain('unlp-informatica');
    expect(ids('INGENIERIA unlp')).toEqual(['unlp-ingenieria']);
  });
  it('encuentra por apodo', () => {
    expect(ids('bellas artes')).toEqual(['unlp-artes']);
  });
  it('sin coincidencias devuelve vacío y sin texto devuelve todas', () => {
    expect(ids('xyz')).toEqual([]);
    expect(ids('')).toHaveLength(inst.facultades.length);
  });
});
