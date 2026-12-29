// Catálogo del lado del navegador: el índice y los planes que usa el usuario,
// en memoria. getCareerData sigue siendo síncrono: PlanContext carga los
// planes antes de usarlos.
import { CareerData } from '../../domain/entities/Materia';
import { armarCareerData } from './armar';
import { Indice, PlanDatos } from './tipos';

const planes = new Map<string, CareerData>();
let indice: Promise<Indice> | null = null;
let indiceListo: Indice | null = null;

// Mientras no cargó el plan: sin materias. Nunca otra carrera, para que nadie
// vea ni guarde progreso contra un plan que no es el suyo.
export const PLAN_VACIO: CareerData = armarCareerData({
  careerInfo: { id: '', universidad: '', nombre: 'Carrera sin definir', plan: '', tituloIntermedio: '', tituloFinal: '', creditosTotales: 0 },
  SUBJECTS: [],
  ELECTIVAS: {},
});

export function cargarIndice(): Promise<Indice> {
  indice ??= fetch('/api/catalogo')
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(`catálogo: HTTP ${r.status}`))))
    .then((i: Indice) => (indiceListo = i))
    .catch(e => { indice = null; throw e; });
  return indice;
}

export function registrarPlan(id: string, datos: PlanDatos) {
  planes.set(id, armarCareerData(datos));
}

// Devuelve los ids que no se pudieron cargar: uno roto no frena los demás.
export async function cargarPlanes(ids: string[]): Promise<string[]> {
  const faltan = ids.filter(id => !planes.has(id));
  if (!faltan.length) return [];
  const versiones = new Map((await cargarIndice()).planes.map(p => [p.id, p.version]));
  const resultados = await Promise.allSettled(faltan.map(async id => {
    // Un plan despublicado no está en el índice: se pide sin versión.
    const v = versiones.get(id);
    const r = await fetch(`/api/planes/${encodeURIComponent(id)}${v ? `?v=${encodeURIComponent(v)}` : ''}`);
    if (!r.ok) throw new Error(`plan ${id}: HTTP ${r.status}`);
    registrarPlan(id, await r.json());
  }));
  return faltan.filter((_, i) => resultados[i].status === 'rejected');
}

export const getCareerData = (id: string): CareerData => planes.get(id) ?? PLAN_VACIO;

const resumen = (id: string) => indiceListo?.planes.find(p => p.id === id);
export const nombreCorto = (id: string | null | undefined): string =>
  (id && (resumen(id)?.nombre_corto ?? planes.get(id)?.careerInfo.nombre)) || 'Carrera sin definir';
export const nombreLargo = (id: string | null | undefined): string => {
  const p = id ? resumen(id) : undefined;
  if (p) return p.anio_plan ? `${p.nombre} (Plan ${p.anio_plan})` : p.nombre;
  return (id && planes.get(id)?.careerInfo.nombre) || 'Carrera sin definir';
};

export const prefijoDe = (id: string): string | null => planes.get(id)?.careerInfo.prefijoMaterias ?? null;

// ¿Alguna de estas carreras tiene materias cuyo código arranca con `prefijo`?
// (las licenciaturas UTN 2026 reusan códigos 'SIS-' de Sistemas).
export const algunaCarreraUsaPrefijo = (prefijo: string, ids: string[]): boolean =>
  ids.some(id => getCareerData(id).ALL.some(m => m.id.startsWith(prefijo)));

// Solo para tests.
export function _reiniciarCatalogo() { planes.clear(); indice = null; indiceListo = null; }
