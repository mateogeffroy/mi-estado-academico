import { CareerData, Materia } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';

const ELEGIDA = new Set(['aprobada', 'cursada', 'cursando']);

// Materias de la barra "Tu carrera": las obligatorias en orden, y de las
// electivas solo las que el usuario eligió (cursando, cursada o aprobada),
// cada una al final del nivel para el que se sugiere. Las electivas sin
// nivel conocido van al final.
export function materiasDeLaBarra(career: CareerData, estados: MateriasEstado): Materia[] {
  const obligatorias = new Set(career.SUBJECTS.map(m => m.id));
  const nivelDe = new Map<string, number>();
  for (const [nivel, lista] of Object.entries(career.ELECTIVAS ?? {})) {
    for (const m of lista) nivelDe.set(m.id, Number(nivel));
  }

  const pendientes = career.ALL.filter(m => !obligatorias.has(m.id) && ELEGIDA.has(estados[m.id]));
  const resultado: Materia[] = [];
  const lista = career.SUBJECTS.filter(m => !m.isElectivePlaceholder);

  lista.forEach((m, i) => {
    resultado.push(m);
    if (lista[i + 1]?.level === m.level) return;
    // Último del nivel: van acá las electivas de ese nivel.
    const delNivel = pendientes.filter(e => (nivelDe.get(e.id) ?? e.level) === m.level);
    resultado.push(...delNivel);
    for (const e of delNivel) pendientes.splice(pendientes.indexOf(e), 1);
  });

  return [...resultado, ...pendientes];
}
