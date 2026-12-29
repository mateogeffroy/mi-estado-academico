// Lectura del catálogo desde el servidor (Worker o next dev), con la clave anon.
import { createClient } from '@supabase/supabase-js';
import { Indice, PlanDatos } from './tipos';

const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string, { auth: { persistSession: false } });

export async function obtenerIndice(): Promise<Indice> {
  const s = db();
  const [u, f, p] = await Promise.all([
    s.from('universidades').select('id, nombre, sigla').order('nombre'),
    s.from('facultades').select('id, universidad_id, nombre, ciudad, apodos').order('nombre'),
    s.from('planes').select('id, facultad_id, nombre, nombre_corto, anio_plan, updated_at').eq('publicado', true).order('nombre'),
  ]);
  const error = u.error ?? f.error ?? p.error;
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  return {
    universidades: u.data ?? [],
    facultades: f.data ?? [],
    planes: (p.data ?? []).map(({ updated_at, ...resto }) => ({ ...resto, version: updated_at })),
  };
}

// Sin filtrar por publicado: quien ya tiene la carrera la sigue viendo.
export async function obtenerPlan(id: string): Promise<PlanDatos | null> {
  const { data, error } = await db().from('planes').select('datos').eq('id', id).maybeSingle();
  if (error) throw new Error(`No se pudo leer el plan ${id}: ${error.message}`);
  return (data?.datos as PlanDatos) ?? null;
}

// Respuesta cacheada en el borde con la Cache API del Worker (clave: la URL
// completa, como texto: workerd rechaza el Request que arma Next con "Invalid
// URL: [object Request]"). En next dev no existe caches.default y se responde directo.
export async function conCache(request: Request, armar: () => Promise<Response>): Promise<Response> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  if (cache) {
    const guardada = await cache.match(request.url);
    if (guardada) return guardada;
  }
  const respuesta = await armar();
  if (cache && respuesta.ok) await cache.put(request.url, respuesta.clone());
  return respuesta;
}
