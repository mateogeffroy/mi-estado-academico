import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { validarPlan } from './validarPlan';

const m = (id: string, extra: Record<string, unknown> = {}) => ({ id, name: id, level: 1, correlCursada: [], correlAprobada: [], ...extra });
const plan = (SUBJECTS: unknown[], careerInfo: Record<string, unknown> = {}) => ({
  careerInfo: { id: 'x', universidad: 'U', nombre: 'Plan', plan: '2026', tituloIntermedio: '', tituloFinal: 'T', creditosTotales: 0, ...careerInfo },
  SUBJECTS,
  ELECTIVAS: {},
});

describe('validarPlan', () => {
  it('acepta un plan correcto', () => {
    expect(validarPlan(plan([m('SIS-01'), m('SIS-02', { correlCursada: ['SIS-01'] })]))).toEqual([]);
  });
  it('marca ids repetidos', () => {
    expect(validarPlan(plan([m('SIS-01'), m('SIS-01')])).join('\n')).toContain("'SIS-01' repetida");
  });
  it('marca correlativas que no están en el plan', () => {
    expect(validarPlan(plan([m('SIS-02', { correlAprobada: ['XX-9'] })])).join('\n')).toContain("'SIS-02' pide 'XX-9', que no está en el plan");
  });
  it('marca ciclos de correlativas', () => {
    expect(validarPlan(plan([m('A', { correlCursada: ['B'] }), m('B', { correlAprobada: ['A'] })])).join('\n')).toContain('ciclo');
  });
  it('marca horarios inválidos', () => {
    const dias = (inicio: string, fin: string) => ({ comisiones: [{ id: 'S1', dias: [{ nombre: 'Lunes', inicio, fin }] }] });
    expect(validarPlan(plan([m('A', dias('20:00', '18:00'))])).join('\n')).toContain('horario');
    expect(validarPlan(plan([m('A', dias('8', '10:00'))])).join('\n')).toContain('horario');
  });
  it('pide nombre del plan y nivel numérico', () => {
    expect(validarPlan(plan([m('A')], { nombre: '' })).join('\n')).toContain('nombre');
    expect(validarPlan(plan([m('A', { level: 'uno' })])).join('\n')).toContain('nivel');
  });
  it('rechaza algo que no es un plan', () => {
    expect(validarPlan(null).length).toBeGreaterThan(0);
    expect(validarPlan({ careerInfo: {} }).length).toBeGreaterThan(0);
  });
});

describe('validarPlan sobre los planes reales', () => {
  for (const f of readdirSync('supabase/catalogo/planes')) {
    it(f, () => expect(validarPlan(JSON.parse(readFileSync(`supabase/catalogo/planes/${f}`, 'utf8')))).toEqual([]));
  }
});
