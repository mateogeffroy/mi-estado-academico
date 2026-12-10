import { BloqueClase } from './agenda';

const cuatrisCompatibles = (a: BloqueClase['cuatrimestre'], b: BloqueClase['cuatrimestre']) =>
  a === 'A' || b === 'A' || a === b;

// Los "HH:MM" se comparan como texto: con el cero adelante el orden
// lexicográfico es el cronológico.
export function seSuperponen(a: BloqueClase, b: BloqueClase): boolean {
  return a.dia === b.dia && cuatrisCompatibles(a.cuatrimestre, b.cuatrimestre) && a.inicio < b.fin && b.inicio < a.fin;
}

export function conflictos(bloques: BloqueClase[]): [BloqueClase, BloqueClase][] {
  const pares: [BloqueClase, BloqueClase][] = [];
  for (let i = 0; i < bloques.length; i++) {
    for (let j = i + 1; j < bloques.length; j++) {
      if (bloques[i].materiaId !== bloques[j].materiaId && seSuperponen(bloques[i], bloques[j])) pares.push([bloques[i], bloques[j]]);
    }
  }
  return pares;
}

export interface Borrador {
  cuatri: '1' | '2';
  elecciones: Record<string, string | null>; // materiaId -> comisionId (null = horario cargado a mano)
}
