// Solo para tests: registra en el cliente los planes de supabase/catalogo/planes.
import { readdirSync, readFileSync } from 'node:fs';
import { registrarPlan } from './cliente';

export function registrarPlanesReales() {
  for (const f of readdirSync('supabase/catalogo/planes')) {
    registrarPlan(f.replace(/\.json$/, ''), JSON.parse(readFileSync(`supabase/catalogo/planes/${f}`, 'utf8')));
  }
}
