import { describe, expect, it } from 'vitest';
import Sistemas from '../../../supabase/catalogo/planes/utn-sistemas-2023.json';
import { armarCareerData } from '../catalogo/armar';
import { PlanDatos } from '../catalogo/tipos';
import { armarRecorrido, materiasDeLosAnios } from './recorrido';

const career = armarCareerData(Sistemas as unknown as PlanDatos);
const [primero, segundo] = materiasDeLosAnios(career);

describe('armarRecorrido', () => {
  for (const semilla of [0.1, 0.5, 0.9]) {
    let s = semilla;
    const azar = () => (s = (s * 9301 + 49297) % 233280 / 233280);
    const pasos = armarRecorrido(career, azar);

    it(`arranca sin nada marcado (semilla ${semilla})`, () => {
      expect(Object.values(pasos[0]).filter(e => ['aprobada', 'cursada', 'cursando'].includes(e!))).toEqual([]);
    });

    it(`termina con todo 1º marcado y lo disponible de 2º cursando (semilla ${semilla})`, () => {
      const fin = pasos[pasos.length - 1];
      for (const m of primero) expect(['aprobada', 'cursada', 'cursando']).toContain(fin[m.id]);
      for (const m of segundo) expect(['cursando', 'disabled']).toContain(fin[m.id]);
    });

    it(`marca de a una materia por paso (semilla ${semilla})`, () => {
      expect(pasos).toHaveLength(1 + primero.length + segundo.filter(m => pasos[pasos.length - 1][m.id] === 'cursando').length);
    });
  }
});
