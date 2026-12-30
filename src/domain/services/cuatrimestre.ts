import { BloqueClase, construirHorarioSemanal, DIAS } from './agenda';
import { Comision, Materia } from '../entities/Materia';
import { DetallesMaterias } from '../entities/Progreso';
import { carreraDeComision } from './comisiones';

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

// ¿Se dicta esta comisión en el cuatrimestre? (sin duración o 'A'/'C': en los dos).
export const comisionEnCuatri = (c: Comision, cuatri: '1' | '2') => !c.duration || c.duration === 'A' || c.duration === 'C' || c.duration === cuatri;

// Bloques de una comisión en los dos cuatrimestres (una del 1º no tiene en el 2º).
const cacheBloques = new WeakMap<Comision, BloqueClase[]>();
function bloquesComision(m: Materia, c: Comision): BloqueClase[] {
  if (!cacheBloques.has(c)) {
    const detalles = { [m.id]: { comision: c.id } } as unknown as DetallesMaterias;
    cacheBloques.set(c, (['1', '2'] as const).flatMap(q => {
      const h = construirHorarioSemanal([m], detalles, q);
      return DIAS.flatMap(d => h[d]);
    }));
  }
  return cacheBloques.get(c)!;
}
const chocan = (a: BloqueClase[], b: BloqueClase[]) => a.some(x => b.some(y => x.materiaId !== y.materiaId && seSuperponen(x, y)));

export interface Asignacion { elecciones: Record<string, string>; choques: number }

// Elige una comisión por materia para que se pisen lo menos posible: busca
// con retroceso, las materias con menos opciones primero y, a igual cantidad
// de choques, las comisiones de la propia carrera. `fijas`: comisiones ya
// decididas (p. ej. una anual que viene del cuatrimestre anterior). Las
// materias sin comisiones cargadas no restringen nada.
// ponytail: búsqueda exhaustiva con tope de nodos; alcanza para ~10 materias con pocas comisiones.
export function asignarComisiones(materias: Materia[], cuatri: '1' | '2', fijas: Record<string, string> = {}, propia: string | null = null): Asignacion {
  const opciones = materias
    .filter(m => m.comisiones?.length)
    .map(m => {
      const todas = m.comisiones!.filter(c => (fijas[m.id] ? c.id === fijas[m.id] : comisionEnCuatri(c, cuatri)));
      const orden = [...todas.filter(c => carreraDeComision(c.id) === propia), ...todas.filter(c => carreraDeComision(c.id) !== propia)];
      return { m, opciones: orden.map(c => ({ id: c.id, bloques: bloquesComision(m, c) })) };
    })
    .filter(o => o.opciones.length)
    .sort((a, b) => a.opciones.length - b.opciones.length);

  let mejor: Asignacion = { elecciones: {}, choques: Infinity };
  let nodos = 0;
  const elegidas: { id: string; bloques: BloqueClase[] }[] = [];
  const buscar = (i: number, choques: number) => {
    if (choques >= mejor.choques || ++nodos > 20000) return;
    if (i === opciones.length) {
      mejor = { elecciones: Object.fromEntries(opciones.map((o, k) => [o.m.id, elegidas[k].id])), choques };
      return;
    }
    for (const c of opciones[i].opciones) {
      const nuevos = elegidas.filter(e => chocan(c.bloques, e.bloques)).length;
      elegidas.push(c);
      buscar(i + 1, choques + nuevos);
      elegidas.pop();
      if (mejor.choques === 0) return;
    }
  };
  buscar(0, 0);
  return mejor.choques === Infinity ? { elecciones: {}, choques: 0 } : mejor;
}
