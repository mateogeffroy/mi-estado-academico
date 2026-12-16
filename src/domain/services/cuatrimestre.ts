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

// Con qué se pisa una comisión candidata: cada bloque suyo contra los ya
// elegidos de otras materias, con el tramo exacto que se superpone.
export interface Choque { con: string; dia: BloqueClase['dia']; inicio: string; fin: string; cuatri: BloqueClase['cuatrimestre'] }
export function choquesDe(candidata: BloqueClase[], elegidos: BloqueClase[]): Choque[] {
  const out: Choque[] = [];
  for (const a of candidata) {
    for (const b of elegidos) {
      if (a.materiaId === b.materiaId || !seSuperponen(a, b)) continue;
      out.push({ con: b.materia, dia: a.dia, inicio: a.inicio > b.inicio ? a.inicio : b.inicio, fin: a.fin < b.fin ? a.fin : b.fin, cuatri: a.cuatrimestre === 'A' ? b.cuatrimestre : a.cuatrimestre });
    }
  }
  return out;
}

// Pares en choque sin repetir (una anual aparece en los dos cuatrimestres).
export function unirPares(...listas: [BloqueClase, BloqueClase][][]): [BloqueClase, BloqueClase][] {
  const vistos = new Set<string>();
  return listas.flat().filter(([a, b]) => {
    const k = [a.id, b.id].sort().join('|');
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
}

export interface Borrador {
  cuatri: '1' | '2';
  elecciones: Record<string, string | null>; // materiaId -> comisionId (null = horario cargado a mano)
}
