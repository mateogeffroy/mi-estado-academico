import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { evaluarCorrelatividades } from './evaluarCorrelatividades';

export type Simulacion = Record<string, 'cursada' | 'aprobada'>;

export interface Destrabada {
  materia: Materia;
  gracias: Materia[]; // de las materias simuladas, las que son correlativas de esta
}

// "¿Qué destrabo?": materias que hoy están bloqueadas y pasarían a
// disponibles si las de la simulación quedaran cursadas o aprobadas. Usa el
// mismo motor de correlatividades que el resto de la app.
export function simularDestrabe(estados: MateriasEstado, simulacion: Simulacion, career: CareerData): Destrabada[] {
  const antes = evaluarCorrelatividades(estados, career);
  const despues = evaluarCorrelatividades({ ...estados, ...simulacion }, career);
  const porId = new Map(career.ALL.map(m => [m.id, m]));

  return career.ALL
    .filter(m => !m.isElectivePlaceholder && !(m.id in simulacion) && antes[m.id] === 'disabled' && despues[m.id] === 'available')
    .map(m => ({
      materia: m,
      gracias: [...new Set([...(m.correlCursada ?? []), ...(m.correlAprobada ?? [])])]
        .filter(id => id in simulacion)
        .map(id => porId.get(id)!)
        .filter(Boolean),
    }));
}
