import { describe, it, expect } from 'vitest';
import { diasHasta, proximosExamenes } from './examenes';
import { EventoAcademico } from '../entities/Progreso';

const ev = (o: Partial<EventoAcademico>): EventoAcademico => ({
  id: 'e', materiaId: 'm', nombre: 'x', tipo: 'parcial', fecha: '2026-12-09', hora: null, nota: null, ...o,
});

describe('diasHasta', () => {
  it('cuenta días de calendario locales, sin importar la hora', () => {
    expect(diasHasta('2026-12-09', new Date(2026, 11, 9, 23, 59))).toBe(0);
    expect(diasHasta('2026-12-10', new Date(2026, 11, 9, 0, 1))).toBe(1);
    expect(diasHasta('2026-12-08', new Date(2026, 11, 9))).toBe(-1);
  });
});

describe('proximosExamenes', () => {
  it('solo exámenes de hoy en adelante, ordenados por cercanía', () => {
    const hoy = new Date(2026, 11, 9, 14, 30);
    const lista = proximosExamenes([
      ev({ id: '1', tipo: 'parcial', fecha: '2026-12-12' }),
      ev({ id: '2', tipo: 'entrega', fecha: '2026-12-10' }),
      ev({ id: '3', tipo: 'final', fecha: '2026-12-21' }),
      ev({ id: '4', tipo: 'parcial', fecha: '2026-12-01' }),
    ], id => id, hoy);
    expect(lista.map(e => [e.evento.id, e.dias])).toEqual([['1', 3], ['3', 12]]);
  });

  it('desempata el mismo día por hora, con los sin hora al final', () => {
    const hoy = new Date(2026, 11, 9);
    const lista = proximosExamenes([
      ev({ id: 'a', fecha: '2026-12-11', hora: null }),
      ev({ id: 'b', fecha: '2026-12-11', hora: '18:00' }),
      ev({ id: 'c', fecha: '2026-12-11', hora: '08:00' }),
    ], id => id, hoy);
    expect(lista.map(e => e.evento.id)).toEqual(['c', 'b', 'a']);
  });
});
