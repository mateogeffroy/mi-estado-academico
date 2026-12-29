// El editor de /admin trabaja con una sola lista de materias; las electivas
// llevan el nivel de ELECTIVAS al que pertenecen.
import { CareerInfo, Materia } from '../../domain/entities/Materia';
import { PlanDatos } from './tipos';

export type FilaMateria = Materia & { electivaNivel?: number };

export function aplanar(datos: PlanDatos): FilaMateria[] {
  return [
    ...datos.SUBJECTS,
    ...Object.entries(datos.ELECTIVAS ?? {}).flatMap(([nivel, ms]) => ms.map(m => ({ ...m, electivaNivel: Number(nivel) }))),
  ];
}

export function rearmar(careerInfo: CareerInfo, filas: FilaMateria[]): PlanDatos {
  const SUBJECTS: Materia[] = [];
  const ELECTIVAS: Record<number, Materia[]> = {};
  for (const { electivaNivel, ...m } of filas) {
    if (electivaNivel === undefined) SUBJECTS.push(m);
    else (ELECTIVAS[electivaNivel] ??= []).push(m);
  }
  return { careerInfo, SUBJECTS, ELECTIVAS };
}

const ids = (d: PlanDatos) => aplanar(d).map(m => m.id);
export const materiasQuitadas = (antes: PlanDatos, despues: PlanDatos): string[] => {
  const quedan = new Set(ids(despues));
  return ids(antes).filter(id => !quedan.has(id));
};
