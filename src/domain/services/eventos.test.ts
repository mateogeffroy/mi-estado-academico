import { describe, it, expect } from 'vitest';
import { esExamen, normalizarTipoEvento } from './eventos';

describe('normalizarTipoEvento', () => {
  it('mapea los tipos viejos de texto libre al tipo cerrado', () => {
    expect(normalizarTipoEvento('Parcial')).toBe('parcial');
    expect(normalizarTipoEvento('Trabajo Práctico')).toBe('entrega');
    expect(normalizarTipoEvento('tp')).toBe('entrega');
    expect(normalizarTipoEvento('Recuperatorio')).toBe('recuperatorio');
    expect(normalizarTipoEvento('FINAL')).toBe('final');
  });

  it('manda a "otro" lo que no reconoce, incluido el vacío', () => {
    expect(normalizarTipoEvento('Exposición')).toBe('otro');
    expect(normalizarTipoEvento('')).toBe('otro');
  });
});

describe('esExamen', () => {
  it('cuenta parciales, finales y recuperatorios, no entregas ni otros', () => {
    expect(esExamen('parcial') && esExamen('final') && esExamen('recuperatorio')).toBe(true);
    expect(esExamen('entrega') || esExamen('otro')).toBe(false);
  });
});
