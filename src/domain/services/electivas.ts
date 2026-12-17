import { CareerData } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';

export interface HorasNivel {
  nivel: number;
  objetivo: number;
  aprobadas: number; // horas anuales de electivas aprobadas
  enCurso: number; // cursando o cursadas sin final
  borrador: number; // elegidas en el borrador que todavía no estaban en curso
}

// Horas anuales de electivas por nivel contra lo que pide el plan, con lo
// elegido en el borrador del cuatrimestre aparte. Mismo criterio que el motor
// de correlatividades (evaluarCorrelatividades) para dar un bloque por cumplido.
export function horasElectivas(career: CareerData, estados: MateriasEstado, elegidas: Set<string> = new Set()): HorasNivel[] {
  return career.ALL.filter(m => m.isElectivePlaceholder && m.targetHours && m.level).map(p => {
    const r: HorasNivel = { nivel: p.level!, objetivo: p.targetHours!, aprobadas: 0, enCurso: 0, borrador: 0 };
    for (const e of career.ELECTIVAS?.[p.level!] ?? []) {
      const hs = e.annualHours ?? 0;
      const estado = estados[e.id];
      if (estado === 'aprobada') r.aprobadas += hs;
      else if (estado === 'cursando' || estado === 'cursada') r.enCurso += hs;
      else if (elegidas.has(e.id)) r.borrador += hs;
    }
    return r;
  });
}

// Horas cátedra anuales, el enfoque de la ordenanza ("carga horaria semanal,
// dictado anual"): "5 hs/sem" ya viene en esa unidad -> 5; las electivas
// traen la cursada real y entre paréntesis las anuales: "6 hs/sem (3 hs anuales)" -> 3.
// Sin dato (PPS, "Ingreso"…), null.
export const horasAnuales = (hours?: string): number | null => {
  const n = hours?.match(/(\d+) hs anuales/)?.[1] ?? hours?.match(/^(\d+) hs\/sem/)?.[1];
  return n ? Number(n) : null;
};
