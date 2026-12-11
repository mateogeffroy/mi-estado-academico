import { describe, it, expect } from 'vitest';
import { tipoEnBase } from './SupabaseEventosRepository';
import { ETIQUETA_TIPO, normalizarTipoEvento } from '../../domain/services/eventos';
import type { TipoEvento } from '../../domain/entities/Progreso';

// Valores del enum evento_tipo en producción (más 'Recuperatorio', que suma
// la migración del 9 dic). Si la app escribe otra cosa, Postgres la rechaza.
const ENUM_PRODUCCION = ['Parcial', 'Trabajo Práctico', 'Exposición', 'Final', 'Otro', 'Recuperatorio'];

describe('tipoEnBase', () => {
  const tipos = Object.keys(ETIQUETA_TIPO) as TipoEvento[];

  it('escribe solo valores que el enum de producción acepta', () => {
    for (const t of tipos) expect(ENUM_PRODUCCION).toContain(tipoEnBase(t));
  });

  it('al leerlo de vuelta da el mismo tipo', () => {
    for (const t of tipos) expect(normalizarTipoEvento(tipoEnBase(t))).toBe(t);
  });

  it('entrega se guarda como Trabajo Práctico, para que main la siga viendo igual', () => {
    expect(tipoEnBase('entrega')).toBe('Trabajo Práctico');
  });
});
