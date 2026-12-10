import { describe, expect, it } from 'vitest';
import { careersRegistry, CAREER_MATERIA_PREFIX, NOMBRES_CARRERAS } from './registry';

// El catálogo se carga a mano desde los planes de estudio en PDF, así que lo
// que más se rompe es una correlativa apuntando a un id que no existe (typo)
// o un id repetido dentro de la misma carrera. Esto lo chequea de una sola
// pasada para todas las carreras.
describe('catálogo de carreras', () => {
  const carreras = Object.entries(careersRegistry);

  it.each(carreras)('%s: ids únicos y correlativas que existen', (careerId, data) => {
    const ids = data.ALL.map((m) => m.id);
    expect(new Set(ids).size, `ids duplicados en ${careerId}`).toBe(ids.length);

    for (const materia of data.ALL) {
      for (const req of [...(materia.correlCursada ?? []), ...(materia.correlAprobada ?? [])]) {
        expect(ids, `${careerId}: ${materia.id} depende de ${req}, que no existe`).toContain(req);
        expect(req, `${careerId}: ${materia.id} se depende a sí misma`).not.toBe(materia.id);
      }
    }
  });

  it.each(carreras)('%s: careerInfo.id coincide con la clave del registry', (careerId, data) => {
    expect(data.careerInfo.id).toBe(careerId);
  });

  it('toda carrera del registry tiene nombre corto y entrada de prefijo', () => {
    for (const careerId of Object.keys(careersRegistry)) {
      expect(NOMBRES_CARRERAS[careerId], `falta nombre corto de ${careerId}`).toBeTruthy();
      expect(CAREER_MATERIA_PREFIX, `falta prefijo de ${careerId}`).toHaveProperty(careerId);
    }
  });
});
