// Exporta los planes en código (src/lib/data/**) a supabase/catalogo/planes/<id>.json,
// con la forma que se guarda en la base. Script de una vez, para el pase del
// catálogo a la base: después la fuente es la base y se edita desde /admin.
//
// Uso: npx tsx scripts/exportar-catalogo.ts
import { writeFileSync } from 'node:fs';
import { careersRegistry, CAREER_MATERIA_PREFIX } from '../src/lib/data/registry';

for (const [id, c] of Object.entries(careersRegistry)) {
  const prefijo = CAREER_MATERIA_PREFIX[id];
  const datos = {
    careerInfo: { ...c.careerInfo, ...(prefijo ? { prefijoMaterias: prefijo } : {}) },
    SUBJECTS: c.SUBJECTS,
    ELECTIVAS: c.ELECTIVAS ?? {},
  };
  writeFileSync(`supabase/catalogo/planes/${id}.json`, JSON.stringify(datos, null, 1) + '\n');
  console.log(id);
}
