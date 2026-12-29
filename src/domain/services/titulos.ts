import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';

// Qué falta para cada título. soloFinales: ya cursó todo lo que pide el
// título y solo debe finales.
export interface Titulo { nombre: string; faltan: string[]; soloFinales: boolean }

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

export function titulos(career: CareerData, estadosHoy: MateriasEstado): Titulo[] {
  const { tituloIntermedio, tituloFinal, intermedioHastaNivel } = career.careerInfo;
  const out: Titulo[] = [];
  const soloFinales = (hasta?: number) => {
    const plan = planDe(career, hasta);
    return plan.obligatorias.every(m => estadosHoy[m.id] === 'aprobada' || estadosHoy[m.id] === 'cursada')
      && plan.electivas.every(e => horas(e.opciones, estadosHoy, st => st === 'aprobada') >= e.objetivo);
  };
  if (intermedioHastaNivel && tituloIntermedio) out.push({ nombre: tituloIntermedio, faltan: faltantes(career, estadosHoy, intermedioHastaNivel), soloFinales: soloFinales(intermedioHastaNivel) });
  out.push({ nombre: tituloFinal, faltan: faltantes(career, estadosHoy), soloFinales: soloFinales() });
  return out;
}
