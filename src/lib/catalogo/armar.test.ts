import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { careersRegistry } from '../data/registry';
import { armarCareerData } from './armar';

const leer = (id: string) => JSON.parse(readFileSync(`supabase/catalogo/planes/${id}.json`, 'utf8'));

describe('armarCareerData sobre los planes exportados', () => {
  for (const [id, registro] of Object.entries(careersRegistry)) {
    it(id, () => {
      const armado = armarCareerData(leer(id));
      expect(armado.ALL.map(m => m.id).sort()).toEqual(registro.ALL.map(m => m.id).sort());
      expect(armado.SUBJECTS).toEqual(registro.SUBJECTS);
      expect(armado.careerInfo).toMatchObject(registro.careerInfo);
      expect(armado.getSubjectById(registro.ALL[0].id)).toEqual(registro.ALL[0]);
    });
  }
});
