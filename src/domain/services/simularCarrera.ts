import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { evaluarCorrelatividades } from './evaluarCorrelatividades';
import { dictado } from './dictado';
import { aplicaPlanHoras } from './planHoras';

export interface Cuatri { anio: number; cuatri: 1 | 2 }
// soloFinales: ya cursó todo lo que pide el título y solo debe finales.
export interface Titulo { nombre: string; faltan: string[]; egreso: Cuatri | null; soloFinales: boolean }

export const siguiente = ({ anio, cuatri }: Cuatri): Cuatri => (cuatri === 1 ? { anio, cuatri: 2 } : { anio: anio + 1, cuatri: 1 });
export const antes = (a: Cuatri, b: Cuatri) => a.anio * 2 + a.cuatri < b.anio * 2 + b.cuatri;

export { dictado };

interface Plan {
  obligatorias: Materia[];
  electivas: { nivel: number; objetivo: number; opciones: Materia[] }[];
}

// Lo que pide un título: obligatorias (sin placeholders ni electivas) y horas
// electivas por nivel, hasta `hastaNivel` (sin tope, el título final).
function planDe(career: CareerData, hastaNivel = Infinity): Plan {
  return {
    obligatorias: career.ALL.filter(m => !m.isElectivePlaceholder && m.annualHours === undefined && (m.level ?? 0) <= hastaNivel),
    electivas: career.ALL
      .filter(m => m.isElectivePlaceholder && m.targetHours && m.level && m.level <= hastaNivel)
      .map(p => ({ nivel: p.level!, objetivo: p.targetHours!, opciones: career.ELECTIVAS?.[p.level!] ?? [] })),
  };
}

const horas = (ms: Materia[], estados: MateriasEstado, ok: (e?: string) => boolean) =>
  ms.filter(m => ok(estados[m.id])).reduce((n, m) => n + (m.annualHours ?? 0), 0);

const cumplido = (plan: Plan, estados: MateriasEstado) =>
  plan.obligatorias.every(m => estados[m.id] === 'aprobada') &&
  plan.electivas.every(e => horas(e.opciones, estados, s => s === 'aprobada') >= e.objetivo);

// Qué falta hoy para un título, en palabras: "final de X", "X (cursando)",
// "4º nivel completo (6 materias)", "2 hs de electivas de 5º".
export function faltantes(career: CareerData, estados: MateriasEstado, hastaNivel?: number): string[] {
  const plan = planDe(career, hastaNivel);
  const out: string[] = [];
  const niveles = [...new Set(plan.obligatorias.map(m => m.level ?? 0))].sort((a, b) => a - b);
  for (const nivel of niveles) {
    const delNivel = plan.obligatorias.filter(m => (m.level ?? 0) === nivel);
    const pendientes = delNivel.filter(m => estados[m.id] !== 'aprobada');
    // Con más de 3 pendientes, el nivel va resumido: "4º nivel (7 materias, 7 cursando)".
    if (pendientes.length > 3) {
      const cursando = pendientes.filter(m => estados[m.id] === 'cursando').length;
      const finales = pendientes.filter(m => estados[m.id] === 'cursada').length;
      const detalle = [`${pendientes.length} materias`, cursando && `${cursando} cursando`, finales && `${finales} con final pendiente`].filter(Boolean).join(', ');
      out.push(`${pendientes.length === delNivel.length && !cursando && !finales ? `${nivel}º nivel completo` : `${nivel}º nivel`} (${detalle})`);
      continue;
    }
    for (const m of pendientes) {
      const nombre = m.name.replace(/\s*\(.*\)\s*$/, '');
      out.push(estados[m.id] === 'cursada' ? `final de ${nombre}` : estados[m.id] === 'cursando' ? `${nombre} (cursando)` : nombre);
    }
  }
  for (const e of plan.electivas) {
    const faltan = e.objetivo - horas(e.opciones, estados, s => s === 'aprobada');
    if (faltan > 0) out.push(`${faltan} hs de electivas de ${e.nivel}º`);
  }
  return out;
}

// Un cuatrimestre del camino simulado: qué materias arrancan (y cuándo terminan).
export interface Paso { cuatri: Cuatri; inicia: { materia: Materia; termina: Cuatri }[] }
export interface Simulacion {
  final: Cuatri | null;
  intermedio: Cuatri | null;
  pasos: Paso[];
  sinCorrelativasDesde: Cuatri | null; // desde cuándo rige la regla de horas (ver planHoras.ts)
}
export interface OpcionesSimulacion {
  // La materia no puede arrancar antes de ese cuatrimestre (para medir cuánto pesa atrasarla).
  noAntes?: Record<string, Cuatri>;
  // Finales pendientes que se rinden recién al terminar ese cuatrimestre (por defecto, antes de empezar).
  finalEn?: Record<string, Cuatri>;
}

// Lo que se mide en horas totales y no en carga semanal (la PPS, "200Hrs") no
// ocupa lugar entre las materias del cuatrimestre.
const sinCupo = (m: Materia) => /^\d+\s*hrs?$/i.test(m.hours ?? '');

// Simula la carrera cuatrimestre a cuatrimestre desde `inicio`:
// - el primero se cursa lo del borrador que se dicte en ese cuatrimestre (y,
//   si sobra lugar hasta `tope`, lo que siga); el resto del borrador va
//   primero en el cuatrimestre en que se dicte;
// - lo que ya estaba cursando o cursada se da por aprobado antes de empezar
//   (los finales se rinden en las mesas del receso), salvo lo que está en el
//   borrador o tiene el final más adelante (opciones.finalEn);
// - lo cursado se aprueba al terminar (las anuales, al cerrar el 2º);
// - cada cuatrimestre se cursan hasta `tope` materias habilitadas que se dicten
//   en ese cuatrimestre: primero obligatorias por nivel, después electivas de
//   los niveles que todavía no completaron horas. Lo sin carga (PPS) no ocupa lugar.
// Devuelve el último cuatrimestre de cursada de cada título (null si no se
// puede completar, p. ej. no alcanzan las electivas cargadas) y el camino.
export function simularCarrera(career: CareerData, estadosHoy: MateriasEstado, borrador: string[], inicio: Cuatri, tope: number, opciones: OpcionesSimulacion = {}): Simulacion {
  const final = planDe(career);
  const hastaNivel = career.careerInfo.intermedioHastaNivel;
  const intermedio = hastaNivel ? planDe(career, hastaNivel) : null;
  const enBorrador = new Set(borrador);
  const { noAntes = {}, finalEn = {} } = opciones;

  let estados: MateriasEstado = { ...estadosHoy };
  for (const [id, e] of Object.entries(estados)) {
    if ((e === 'cursando' || e === 'cursada') && !enBorrador.has(id) && !finalEn[id]) estados[id] = 'aprobada';
  }
  estados = evaluarCorrelatividades(estados, career);

  const res: Simulacion = { final: null, intermedio: null, pasos: [], sinCorrelativasDesde: aplicaPlanHoras(career, estados) ? inicio : null };
  const anterior = (c: Cuatri): Cuatri => (c.cuatri === 2 ? { anio: c.anio, cuatri: 1 } : { anio: c.anio - 1, cuatri: 2 });
  if (cumplido(final, estados) && !borrador.length) return { ...res, final: anterior(inicio), intermedio: anterior(inicio) };

  let actual = inicio;
  let enCurso: { m: Materia; termina: Cuatri }[] = [];
  const porId = new Map(career.ALL.map(m => [m.id, m]));
  // Del borrador, lo que todavía no se pudo empezar: va primero cuando se dicte.
  const pendientesBorrador = new Set(borrador.filter(id => estados[id] !== 'aprobada'));

  for (let i = 0; i < 30; i++) {
    const paso: Paso = { cuatri: actual, inicia: [] };
    const elegir = (m: Materia) => {
      const d = dictado(m);
      // Una anual que ya venía cursándose (borrador en el 2º) termina este cuatrimestre.
      const termina = d === 'A' && actual.cuatri === 1 ? siguiente(actual) : actual;
      enCurso.push({ m, termina });
      paso.inicia.push({ materia: m, termina });
      estados[m.id] = 'cursando';
      pendientesBorrador.delete(m.id);
    };
    const libres = () => tope - enCurso.filter(c => !sinCupo(c.m)).length;
    const seDicta = (m: Materia) => {
      const d = dictado(m);
      return d === 'C' || (d === 'A' ? actual.cuatri === 1 : Number(d) === actual.cuatri);
    };
    const permitido = (m: Materia) => !noAntes[m.id] || !antes(actual, noAntes[m.id]);

    if (i === 0) {
      // Lo del borrador se cursa aunque supere el tope (es lo que el alumno eligió).
      for (const id of [...pendientesBorrador]) {
        const m = porId.get(id);
        if (!m || !permitido(m)) continue;
        const d = dictado(m);
        if (d === 'C' || d === 'A' || Number(d) === actual.cuatri) elegir(m);
      }
    }
    {
      const sePuede = (m: Materia) => estados[m.id] === 'available' && seDicta(m) && permitido(m);
      for (const id of pendientesBorrador) {
        const m = porId.get(id);
        if (m && sePuede(m) && (sinCupo(m) || libres() > 0)) elegir(m);
      }
      const candidatas = final.obligatorias.filter(sePuede).sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
      for (const m of candidatas) if (sinCupo(m) || libres() > 0) elegir(m);
      for (const e of final.electivas) {
        let tiene = horas(e.opciones, estados, s => s === 'aprobada' || s === 'cursando');
        for (const m of [...e.opciones].filter(sePuede).sort((a, b) => (b.annualHours ?? 0) - (a.annualHours ?? 0))) {
          if (tiene >= e.objetivo || libres() <= 0) break;
          elegir(m);
          tiene += m.annualHours ?? 0;
        }
      }
    }
    if (paso.inicia.length) res.pasos.push(paso);
    // Lo del borrador que no se dicta en el primer cuatrimestre queda disponible para cuando se dicte.
    // Una recursada que no se recursa al final no se recursa: queda el final, que se rinde.
    if (i === 0) {
      for (const id of pendientesBorrador) {
        if (estados[id] === 'cursando') estados[id] = 'available';
        else if (estados[id] === 'cursada') { estados[id] = 'aprobada'; pendientesBorrador.delete(id); }
      }
    }

    // Fin del cuatrimestre: se aprueba lo que termina, se rinden los finales
    // que tocaban y se reevalúan correlativas.
    for (const c of enCurso.filter(c => !antes(actual, c.termina))) estados[c.m.id] = 'aprobada';
    enCurso = enCurso.filter(c => antes(actual, c.termina));
    for (const [id, c] of Object.entries(finalEn)) if (!antes(actual, c) && estados[id] === 'cursada') estados[id] = 'aprobada';
    estados = evaluarCorrelatividades(estados, career);
    if (!res.sinCorrelativasDesde && aplicaPlanHoras(career, estados)) res.sinCorrelativasDesde = siguiente(actual);

    if (intermedio && !res.intermedio && cumplido(intermedio, estados)) res.intermedio = actual;
    if (cumplido(final, estados)) {
      res.final = actual;
      if (intermedio && !res.intermedio) res.intermedio = actual;
      return res;
    }
    actual = siguiente(actual);
  }
  return res;
}

export function titulos(career: CareerData, estadosHoy: MateriasEstado, sim: { final: Cuatri | null; intermedio: Cuatri | null }): Titulo[] {
  const { tituloIntermedio, tituloFinal, intermedioHastaNivel } = career.careerInfo;
  const out: Titulo[] = [];
  const soloFinales = (hasta?: number) => {
    const plan = planDe(career, hasta);
    return plan.obligatorias.every(m => estadosHoy[m.id] === 'aprobada' || estadosHoy[m.id] === 'cursada')
      && plan.electivas.every(e => horas(e.opciones, estadosHoy, st => st === 'aprobada') >= e.objetivo);
  };
  if (intermedioHastaNivel && tituloIntermedio) out.push({ nombre: tituloIntermedio, faltan: faltantes(career, estadosHoy, intermedioHastaNivel), egreso: sim.intermedio, soloFinales: soloFinales(intermedioHastaNivel) });
  out.push({ nombre: tituloFinal, faltan: faltantes(career, estadosHoy), egreso: sim.final, soloFinales: soloFinales() });
  return out;
}
