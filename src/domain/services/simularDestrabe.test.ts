import { describe, expect, it } from 'vitest';
import { CareerData, Materia } from '../entities/Materia';
import { simularDestrabe } from './simularDestrabe';

const m = (id: string, correlCursada: string[] = [], correlAprobada: string[] = []): Materia => ({ id, name: id, correlCursada, correlAprobada });
const ALL = [m('A'), m('B'), m('C', ['A']), m('D', [], ['A']), m('E', ['A', 'B'])];
const career = { ALL, SUBJECTS: ALL, getSubjectById: (id: string) => ALL.find(x => x.id === id) } as unknown as CareerData;

describe('simularDestrabe', () => {
  it('cursada destraba lo que pide cursada; aprobada, también lo que pide aprobada', () => {
    const estados = { A: 'cursando', B: 'cursando' } as const;
    expect(simularDestrabe(estados, { A: 'cursada' }, career).map(d => d.materia.id)).toEqual(['C']);
    expect(simularDestrabe(estados, { A: 'aprobada' }, career).map(d => d.materia.id)).toEqual(['C', 'D']);
  });

  it('dice gracias a qué materias simuladas se destraba cada una', () => {
    const [e] = simularDestrabe({ A: 'cursando', B: 'cursando', C: 'aprobada', D: 'aprobada' }, { A: 'cursada', B: 'cursada' }, career);
    expect(e.materia.id).toBe('E');
    expect(e.gracias.map(g => g.id)).toEqual(['A', 'B']);
  });
});
