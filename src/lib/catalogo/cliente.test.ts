import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PLAN_VACIO, _reiniciarCatalogo, cargarPlanes, getCareerData, nombreCorto } from './cliente';

const datos = { careerInfo: { id: 'a', universidad: 'U', nombre: 'Plan A', plan: '', tituloIntermedio: '', tituloFinal: '', creditosTotales: 0 }, SUBJECTS: [{ id: 'A-1', name: 'Uno', level: 1 }], ELECTIVAS: {} };
const indice = { universidades: [], facultades: [], planes: [{ id: 'a', facultad_id: 'f', nombre: 'Plan A', nombre_corto: 'A corto', anio_plan: 2026, version: 'v1' }] };
const responder = (estadoPlan = 200) => vi.fn(async (url: string) =>
  url === '/api/catalogo' ? Response.json(indice) : estadoPlan === 200 ? Response.json(datos) : new Response('', { status: estadoPlan }));

beforeEach(() => { _reiniciarCatalogo(); });

describe('cliente del catálogo', () => {
  it('carga el plan con la versión del índice y lo deja disponible', async () => {
    const f = responder(); vi.stubGlobal('fetch', f);
    await cargarPlanes(['a']);
    expect(f).toHaveBeenCalledWith('/api/planes/a?v=v1');
    expect(getCareerData('a').getSubjectById('A-1')?.name).toBe('Uno');
    expect(nombreCorto('a')).toBe('A corto');
  });
  it('sin cargar devuelve el plan vacío, nunca otra carrera', () => {
    expect(getCareerData('no-cargado')).toBe(PLAN_VACIO);
    expect(PLAN_VACIO.ALL).toEqual([]);
  });
  it('si un plan falla, carga los demás y devuelve cuáles fallaron', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url === '/api/catalogo' ? Response.json(indice) : url.startsWith('/api/planes/a') ? Response.json(datos) : new Response('', { status: 404 })));
    expect(await cargarPlanes(['a', 'roto'])).toEqual(['roto']);
    expect(getCareerData('a').ALL).toHaveLength(1);
    expect(getCareerData('roto')).toBe(PLAN_VACIO);
  });
});
