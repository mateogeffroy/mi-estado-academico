// Genera el SQL para cargar el catálogo en la base, un archivo por plan para
// que entre en el SQL Editor de Supabase: supabase/catalogo/sql/00-instituciones.sql
// y supabase/catalogo/sql/NN-<id>.sql. Se puede volver a correr: hace upsert.
//
// Uso: npx tsx scripts/sql-catalogo.ts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const dir = 'supabase/catalogo/sql';
const inst = JSON.parse(readFileSync('supabase/catalogo/instituciones.json', 'utf8'));
const txt = (v: string | null | undefined) => (v == null ? 'null' : `'${v.replace(/'/g, "''")}'`);
const arr = (vs: string[]) => `array[${vs.map(txt).join(', ')}]::text[]`;

rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

const cabecera = '-- Generado por scripts/sql-catalogo.ts. No editar a mano.\n';
writeFileSync(`${dir}/00-instituciones.sql`, cabecera +
  inst.universidades.map((u: { id: string; nombre: string; sigla: string }) =>
    `insert into universidades (id, nombre, sigla) values (${txt(u.id)}, ${txt(u.nombre)}, ${txt(u.sigla)})\n  on conflict (id) do update set nombre = excluded.nombre, sigla = excluded.sigla;\n`).join('') +
  inst.facultades.map((f: { id: string; universidad_id: string; nombre: string; ciudad: string; apodos: string[] }) =>
    `insert into facultades (id, universidad_id, nombre, ciudad, apodos) values (${txt(f.id)}, ${txt(f.universidad_id)}, ${txt(f.nombre)}, ${txt(f.ciudad)}, ${arr(f.apodos)})\n  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;\n`).join(''));

inst.planes.forEach((p: { id: string; facultad_id: string; nombre: string; nombre_corto: string; anio_plan: number }, i: number) => {
  const datos = readFileSync(`supabase/catalogo/planes/${p.id}.json`, 'utf8').trim();
  if (datos.includes('$plan$')) throw new Error(`${p.id}: el JSON contiene el delimitador $plan$`);
  writeFileSync(`${dir}/${String(i + 1).padStart(2, '0')}-${p.id}.sql`, cabecera +
    `insert into planes (id, facultad_id, nombre, nombre_corto, anio_plan, datos, publicado) values (${txt(p.id)}, ${txt(p.facultad_id)}, ${txt(p.nombre)}, ${txt(p.nombre_corto)}, ${p.anio_plan}, $plan$${datos}$plan$::jsonb, true)\n` +
    `  on conflict (id) do update set facultad_id = excluded.facultad_id, nombre = excluded.nombre, nombre_corto = excluded.nombre_corto, anio_plan = excluded.anio_plan, datos = excluded.datos;\n`);
});
console.log(`${inst.planes.length + 1} archivos en ${dir}`);
