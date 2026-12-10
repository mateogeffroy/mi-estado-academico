import { describe, it, expect } from 'vitest';
import { buscar, ItemBusqueda } from './buscador';

const items: ItemBusqueda[] = [
  { id: '1', tipo: 'materia', titulo: 'Física I', href: '/materia/1' },
  { id: '2', tipo: 'materia', titulo: 'Análisis Matemático II', href: '/materia/2' },
  { id: '3', tipo: 'examen', titulo: 'Parcial Física I', href: '/examenes' },
  { id: '4', tipo: 'seccion', titulo: 'Horario', href: '/horario' },
];

describe('buscar', () => {
  it('ignora acentos y mayúsculas, y prioriza el título que empieza con la búsqueda', () => {
    expect(buscar('fisica', items).map(i => i.id)).toEqual(['1', '3']);
  });

  it('exige todas las palabras, en cualquier orden', () => {
    expect(buscar('mat ana', items).map(i => i.id)).toEqual(['2']);
  });

  it('sin texto no devuelve nada', () => {
    expect(buscar('', items)).toEqual([]);
    expect(buscar('   ', items)).toEqual([]);
  });

  it('respeta el límite', () => {
    expect(buscar('i', items, 2)).toHaveLength(2);
  });
});
