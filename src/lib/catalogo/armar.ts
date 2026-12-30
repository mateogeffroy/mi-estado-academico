import { CareerData } from '../../domain/entities/Materia';
import { PlanDatos } from './tipos';

// Un plan guardado en la base, con ALL y getSubjectById como los usa la app.
export function armarCareerData(datos: PlanDatos): CareerData {
  const ELECTIVAS = datos.ELECTIVAS ?? {};
  const ALL = [...datos.SUBJECTS, ...Object.values(ELECTIVAS).flat()];
  const porId = new Map(ALL.map(m => [m.id, m]));
  return { careerInfo: datos.careerInfo, SUBJECTS: datos.SUBJECTS, ELECTIVAS, ALL, getSubjectById: (id: string) => porId.get(id) };
}
