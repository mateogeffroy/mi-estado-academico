import { CareerData, Materia } from '../../domain/entities/Materia';
import { EstadoMateria, MateriasEstado } from '../../domain/entities/Progreso';
import { evaluarCorrelatividades } from '../../domain/services/evaluarCorrelatividades';

// Materias de 1º y 2º año, sin electivas.
export const materiasDeLosAnios = (career: CareerData): [Materia[], Materia[]] => {
  const de = (n: number) => career.SUBJECTS.filter(m => m.level === n && !m.isElectivePlaceholder);
  return [de(1), de(2)];
};

// Los pasos de la animación de la landing, cada uno con el estado de todo el
// plan evaluado por el motor real de correlativas:
// 1. el plan sin nada marcado;
// 2. las de 1º, de a una y en orden al azar, como aprobada, cursada o cursando;
// 3. las de 2º que quedaron disponibles, de a una, como cursando.
export function armarRecorrido(career: CareerData, azar: () => number = Math.random): MateriasEstado[] {
  const [primero, segundo] = materiasDeLosAnios(career);
  const marcadas: MateriasEstado = {};
  const pasos = [evaluarCorrelatividades(marcadas, career)];
  const marcar = (id: string, estado: EstadoMateria) => {
    marcadas[id] = estado;
    pasos.push(evaluarCorrelatividades(marcadas, career));
  };
  const mezclar = <T,>(xs: T[]) => xs.map(x => [azar(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

  // Una de 1º puede pedir otra de 1º: se marca recién cuando queda disponible.
  let faltan = mezclar(primero);
  while (faltan.length) {
    const actual = pasos[pasos.length - 1];
    const lista = faltan.find(m => actual[m.id] !== 'disabled') ?? faltan[0];
    const r = azar();
    marcar(lista.id, r < 0.65 ? 'aprobada' : r < 0.9 ? 'cursada' : 'cursando');
    faltan = faltan.filter(m => m !== lista);
  }
  for (const m of mezclar(segundo)) {
    if (pasos[pasos.length - 1][m.id] === 'available') marcar(m.id, 'cursando');
  }
  return pasos;
}
