import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { antes, Cuatri, OpcionesSimulacion, optimizarCarrera, Pesos, PESOS_POR_NIVEL, siguiente, simularCarrera, Simulacion } from './simularCarrera';

export type Prioridad = 1 | 2 | 3;
// atraso: cuántos cuatrimestres se corre la recibida si esto se atrasa uno.
export interface Item { materia: Materia; prioridad: Prioridad; atraso: number; inicio?: Cuatri; termina?: Cuatri }
// Electivas de un nivel: horas que pide, las que ya tenés (cursadas o aprobadas) y cuándo cursar el resto.
export interface ElectivasNivel { nivel: number; objetivo: number; hechas: number; plan: { materia: Materia; cuatri: Cuatri }[] }
export interface Roadmap {
  sim: Simulacion;
  pesos: Pesos;
  // El camino de siempre (obligatorias por nivel, electivas al final), para comparar.
  porNivel: Simulacion;
  electivas: ElectivasNivel[];
  cursadas: Item[];   // en el orden del camino
  finales: Item[];    // finales pendientes (materias cursadas)
}

const indice = (c: Cuatri | null) => (c ? c.anio * 2 + c.cuatri : Infinity);

// Prioridad de cada cosa pendiente, midiendo en vez de adivinar: se simula
// atrasándola un cuatrimestre (o su final, una mesa) y se mira cuánto se
// corre la recibida.
// 1 = si se atrasa, se atrasa la recibida; 2 = destraba otras pero tiene
// margen; 3 = flexible.
// `fijas`: restricciones fijas (p. ej. en el plan ideal, ninguna materia antes de su año).
export function armarRoadmap(career: CareerData, estados: MateriasEstado, borrador: string[], inicio: Cuatri, tope: number, fijas: OpcionesSimulacion = {}): Roadmap {
  // El mejor camino que encuentra el motor; los atrasos se miden con esa misma forma de elegir.
  const { sim, pesos } = optimizarCarrera(career, estados, borrador, inicio, tope, fijas);
  const simular = (o: OpcionesSimulacion = {}) =>
    simularCarrera(career, estados, borrador, inicio, tope, { pesos, comisiones: fijas.comisiones, noAntes: { ...fijas.noAntes, ...o.noAntes }, finalEn: { ...fijas.finalEn, ...o.finalEn } });
  const base = indice(sim.final);
  const atraso = (o: OpcionesSimulacion) => {
    const otro = indice(simular(o).final);
    if (otro === base) return 0;
    return otro === Infinity ? 99 : Math.max(0, otro - base);
  };
  // Lo que todavía falta y depende de una materia (por cursada o por aprobada).
  const pendientes = career.ALL.filter(m => !m.isElectivePlaceholder && estados[m.id] !== 'aprobada');
  const destraba = (id: string, soloAprobada = false) =>
    pendientes.some(m => m.correlAprobada?.includes(id) || (!soloAprobada && m.correlCursada?.includes(id)));
  const prioridad = (a: number, abre: boolean): Prioridad => (a > 0 ? 1 : abre ? 2 : 3);

  const cursadas: Item[] = sim.pasos.flatMap(p => p.inicia.map(({ materia, termina }) => {
    const a = atraso({ noAntes: { [materia.id]: siguiente(p.cuatri) } });
    // Una recursada ya está cursada: recursarla no destraba nada.
    const abre = estados[materia.id] !== 'cursada' && destraba(materia.id);
    return { materia, prioridad: prioridad(a, abre), atraso: a, inicio: p.cuatri, termina };
  }));

  // Finales pendientes: los de materias cursadas que no se vuelven a cursar.
  const enBorrador = new Set(borrador);
  const finales: Item[] = career.ALL
    .filter(m => estados[m.id] === 'cursada' && !enBorrador.has(m.id))
    .map(materia => {
      // Atrasar el final una mesa: rendirlo recién al terminar el primer cuatrimestre.
      const a = atraso({ finalEn: { [materia.id]: inicio } });
      return { materia, prioridad: prioridad(a, destraba(materia.id, true)), atraso: a };
    })
    .sort((x, y) => x.prioridad - y.prioridad);

  const electivas: ElectivasNivel[] = career.ALL
    .filter(p => p.isElectivePlaceholder && p.targetHours && p.level)
    .map(p => {
      const opciones = career.ELECTIVAS?.[p.level!] ?? [];
      const ids = new Set(opciones.map(m => m.id));
      return {
        nivel: p.level!,
        objetivo: p.targetHours!,
        hechas: opciones.filter(m => estados[m.id] === 'aprobada' || estados[m.id] === 'cursada').reduce((n, m) => n + (m.annualHours ?? 0), 0),
        plan: sim.pasos.flatMap(ps => ps.inicia.filter(x => ids.has(x.materia.id)).map(x => ({ materia: x.materia, cuatri: ps.cuatri }))),
      };
    });
  const porNivel = simularCarrera(career, estados, borrador, inicio, tope, { ...fijas, pesos: PESOS_POR_NIVEL });

  return { sim, pesos, porNivel, electivas, cursadas, finales };
}

export { antes };
