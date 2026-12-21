import { CareerData } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { horasAnuales } from './electivas';

// Regla de algunas facultades (UTN-FRLP, "plan de 30 horas"): el umbral son
// las horas cátedra anuales del último nivel, electivas incluidas (Sistemas
// 2023: 22 de obligatorias + 10 de electivas = 32). Si las horas que te
// quedan por cursar no superan eso (menor o igual), no rige ninguna correlatividad.
// Se activa por plan con careerInfo.sinCorrelativasPorHoras.
//
// Horas cátedra anuales: la unidad de la ordenanza ("carga horaria semanal,
// dictado anual"). Lo que no tiene carga (la PPS) no suma.

const obligatorias = (career: CareerData) =>
  career.ALL.filter(m => !m.isElectivePlaceholder && m.annualHours === undefined);
// Regularizada = cursada o aprobada. Lo que se está cursando todavía suma: la
// regla se usa para anotarse en materias que aún no tienen estado.
const regularizada = (estado?: string) => estado === 'cursada' || estado === 'aprobada';

export function umbralPlanHoras(career: CareerData): number | null {
  if (!career.careerInfo?.sinCorrelativasPorHoras) return null;
  const ultimo = Math.max(...career.ALL.map(m => m.level ?? 0));
  const delUltimo = career.ALL.filter(m => m.level === ultimo);
  return obligatorias(career).filter(m => m.level === ultimo).reduce((n, m) => n + (horasAnuales(m.hours) ?? 0), 0)
    + delUltimo.filter(m => m.isElectivePlaceholder).reduce((n, m) => n + (m.targetHours ?? 0), 0);
}

// Lo que falta por cursar: obligatorias sin regularizar (cursando incluidas) y
// las horas electivas de cada nivel que todavía no cubre lo regularizado.
export function horasPorCursar(career: CareerData, estados: MateriasEstado): number {
  const obl = obligatorias(career).filter(m => !regularizada(estados[m.id])).reduce((n, m) => n + (horasAnuales(m.hours) ?? 0), 0);
  const elec = career.ALL.filter(m => m.isElectivePlaceholder && m.targetHours).reduce((n, p) => {
    const hechas = (career.ELECTIVAS?.[p.level ?? -1] ?? []).filter(e => regularizada(estados[e.id])).reduce((h, e) => h + (e.annualHours ?? 0), 0);
    return n + Math.max(0, p.targetHours! - hechas);
  }, 0);
  return obl + elec;
}

export function aplicaPlanHoras(career: CareerData, estados: MateriasEstado): boolean {
  const umbral = umbralPlanHoras(career);
  return umbral !== null && horasPorCursar(career, estados) <= umbral;
}
