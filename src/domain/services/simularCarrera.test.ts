import { describe, it, expect } from 'vitest';
import { dictado, faltantes, optimizarCarrera, simularCarrera, titulos } from './simularCarrera';
import { CareerData, Materia } from '../entities/Materia';

const m = (id: string, level: number, extra: Partial<Materia> = {}): Materia => ({ id, name: id, level, correlCursada: [], correlAprobada: [], ...extra });
const E1 = { id: 'E1', name: 'E1', annualHours: 2, comisiones: [{ id: 'x', duration: '2', dias: [] }], correlCursada: [], correlAprobada: [] };
const E2 = { id: 'E2', name: 'E2', annualHours: 2, comisiones: [{ id: 'y', duration: '1', dias: [] }], correlCursada: [], correlAprobada: [] };
const career = {
  careerInfo: { tituloIntermedio: 'Analista', tituloFinal: 'Ingeniero', intermedioHastaNivel: 1 },
  ALL: [
    m('A', 1), m('SEM', 1, { correlAprobada: ['A'] }),
    m('B', 2, { duration: 'A', correlAprobada: ['A'] }), m('C', 2, { duration: '2' }),
    { id: 'REQ2', name: 'Electivas 2', level: 2, isElectivePlaceholder: true, targetHours: 4 },
    E1, E2,
  ],
  ELECTIVAS: { 2: [E1, E2] },
} as unknown as CareerData;

describe('dictado', () => {
  it('usa la duración de la materia o la de sus comisiones', () => {
    expect(dictado(m('x', 1, { duration: 'A' }))).toBe('A');
    expect(dictado(E1 as Materia)).toBe('2');
    expect(dictado(m('x', 1))).toBe('C');
  });
});

describe('simularCarrera', () => {
  it('respeta correlativas, anuales y en qué cuatrimestre se dicta cada una', () => {
    // Hoy: A cursada (final pendiente). Se arma el 1º de 2027 con SEM.
    const r = simularCarrera(career, { A: 'cursada', SEM: 'available', B: 'available', C: 'available' }, ['SEM'], { anio: 2027, cuatri: 1 }, 3);
    // 1C27: SEM (A se da por aprobada en el receso) -> título intermedio.
    expect(r.intermedio).toEqual({ anio: 2027, cuatri: 1 });
    // Sobra lugar en 1C27 (tope 3): B (anual) y E2 arrancan ya. 2C27: C y E1, B termina.
    expect(r.final).toEqual({ anio: 2027, cuatri: 2 });
    expect(r.pasos.map(p => p.inicia.map(x => x.materia.id))).toEqual([['SEM', 'B', 'E2'], ['C', 'E1']]);
  });

  it('la PPS no es cursada (no aparece) y lo del borrador espera a su cuatrimestre', () => {
    const conPps = { ...career, ALL: [...career.ALL, m('PPS', 2, { hours: '200Hrs' })] } as unknown as CareerData;
    const r = simularCarrera(conPps, { A: 'aprobada', SEM: 'aprobada', B: 'available', C: 'cursando' }, ['C'], { anio: 2027, cuatri: 1 }, 2);
    const primero = r.pasos[0].inicia.map(x => x.materia.id);
    expect(r.pasos.flatMap(p => p.inicia.map(x => x.materia.id))).not.toContain('PPS');
    expect(primero).not.toContain('C'); // C es del 2º: espera
    expect(r.pasos[1].inicia.map(x => x.materia.id)).toContain('C');
  });

  it('atrasar una materia o un final se puede pedir en las opciones', () => {
    const estados = { A: 'cursada', SEM: 'aprobada', B: 'available', C: 'available' } as const;
    const normal = simularCarrera(career, { ...estados }, [], { anio: 2027, cuatri: 1 }, 5);
    const sinFinal = simularCarrera(career, { ...estados }, [], { anio: 2027, cuatri: 1 }, 5, { finalEn: { A: { anio: 2027, cuatri: 1 } } });
    // B pide A aprobada y es anual: con el final de A recién en julio, B arranca un año después.
    expect(sinFinal.final!.anio).toBeGreaterThan(normal.final!.anio);
  });
  it('sin forma de completar las electivas no hay fecha', () => {
    const sinE = { ...career, ELECTIVAS: { 2: [E1] } } as unknown as CareerData;
    expect(simularCarrera(sinE, { A: 'aprobada', SEM: 'aprobada' }, [], { anio: 2027, cuatri: 1 }, 5).final).toBeNull();
  });
});

describe('optimizarCarrera', () => {
  it('busca un orden mejor que el del plan: primero lo que tiene correlativas detrás', () => {
    // Con lugar para una por cuatrimestre: D no destraba nada; A destraba B (del 2º).
    const c = {
      careerInfo: { tituloFinal: 'T' },
      ALL: [m('D', 1, { duration: '1' }), m('A', 1, { duration: '1' }), m('B', 2, { duration: '2', correlCursada: ['A'] })],
    } as unknown as CareerData;
    const estados = { D: 'available', A: 'available', B: 'disabled' } as const;
    const porNivel = simularCarrera(c, { ...estados }, [], { anio: 2027, cuatri: 1 }, 1);
    const mejor = optimizarCarrera(c, { ...estados }, [], { anio: 2027, cuatri: 1 }, 1);
    expect(porNivel.final).toEqual({ anio: 2028, cuatri: 2 }); // D, -, A, B
    expect(mejor.sim.final).toEqual({ anio: 2028, cuatri: 1 }); // A, B, D
  });
});

describe('faltantes y títulos', () => {
  it('nombra finales pendientes, materias y horas electivas', () => {
    const estados = { A: 'cursada', SEM: 'available', B: 'cursando', C: 'available', E1: 'aprobada' } as const;
    expect(faltantes(career, { ...estados }, 1)).toEqual(['final de A', 'SEM']);
    expect(faltantes(career, { ...estados })).toEqual(['final de A', 'SEM', 'B (cursando)', 'C', '2 hs de electivas de 2º']);
    const cuatro = { ...career, ALL: [...career.ALL, m('D', 2), m('F', 2), m('G', 2)] } as unknown as CareerData;
    expect(faltantes(cuatro, { ...estados, D: 'cursando' })).toContain('2º nivel (5 materias, 2 cursando)');
    expect(titulos(career, { ...estados }, { final: null, intermedio: null }).map(t => t.nombre)).toEqual(['Analista', 'Ingeniero']);
  });

  it('marca el título como "solo finales" cuando ya se cursó todo', () => {
    const t = titulos(career, { A: 'cursada', SEM: 'cursada', B: 'cursando', C: 'available' }, { final: null, intermedio: null });
    expect(t.map(x => x.soloFinales)).toEqual([true, false]);
  });
});
