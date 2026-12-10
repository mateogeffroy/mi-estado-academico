import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';

const ELEGIDA = new Set(['aprobada', 'cursada', 'cursando']);

export type SegmentoBarra =
  | { tipo: 'nivel'; nivel: number }
  | { tipo: 'materia'; materia: Materia }
  | { tipo: 'horas'; nivel: number; hechas: number; objetivo: number; estado: 'vacio' | 'parcial' | 'completo' };

// Segmentos de la barra "Tu carrera", nivel por nivel: un divisor, las
// obligatorias, y si el nivel pide horas de electivas, el bloque de horas
// seguido de las electivas que el usuario eligió (cursando, cursada o
// aprobada). Las electivas sin elegir no aparecen; las de nivel desconocido
// van al final.
export function segmentosDeLaBarra(career: CareerData, estados: MateriasEstado): SegmentoBarra[] {
  const obligatorias = new Set(career.SUBJECTS.map(m => m.id));
  const nivelDe = new Map<string, number>();
  for (const [nivel, lista] of Object.entries(career.ELECTIVAS ?? {})) {
    for (const m of lista) nivelDe.set(m.id, Number(nivel));
  }
  const pendientes = career.ALL.filter(m => !obligatorias.has(m.id) && ELEGIDA.has(estados[m.id]));

  const niveles: number[] = [];
  const porNivel = new Map<number, Materia[]>();
  for (const m of career.SUBJECTS) {
    const n = m.level ?? 0;
    if (!porNivel.has(n)) { niveles.push(n); porNivel.set(n, []); }
    if (!m.isElectivePlaceholder) porNivel.get(n)!.push(m);
  }

  const resultado: SegmentoBarra[] = [];
  for (const n of niveles) {
    resultado.push({ tipo: 'nivel', nivel: n });
    resultado.push(...porNivel.get(n)!.map(materia => ({ tipo: 'materia' as const, materia })));

    const requisito = career.SUBJECTS.find(m => m.isElectivePlaceholder && (m.level ?? 0) === n);
    if (requisito) {
      let aprobadas = 0;
      let enCurso = 0;
      for (const e of career.ELECTIVAS?.[n] ?? []) {
        if (estados[e.id] === 'aprobada') aprobadas += e.annualHours ?? 0;
        else if (ELEGIDA.has(estados[e.id])) enCurso += e.annualHours ?? 0;
      }
      const objetivo = requisito.targetHours ?? 0;
      const hechas = aprobadas + enCurso;
      const estado = aprobadas >= objetivo ? 'completo' : hechas > 0 ? 'parcial' : 'vacio';
      resultado.push({ tipo: 'horas', nivel: n, hechas, objetivo, estado });
    }

    const delNivel = pendientes.filter(e => (nivelDe.get(e.id) ?? e.level) === n);
    resultado.push(...delNivel.map(materia => ({ tipo: 'materia' as const, materia })));
    for (const e of delNivel) pendientes.splice(pendientes.indexOf(e), 1);
  }

  return [...resultado, ...pendientes.map(materia => ({ tipo: 'materia' as const, materia }))];
}
