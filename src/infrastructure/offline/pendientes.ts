// Cambios hechos en el dispositivo que todavía no llegaron a la base. Se
// guarda uno por cosa (materia o evento): si se cambia dos veces la misma
// cosa sin conexión, queda el último. Al volver la red se mandan y pisan lo
// que haya en la nube para esa cosa; lo demás se sigue leyendo de la nube.
import { DetalleMateria, DetallesMaterias, EstadoMateria, EventoAcademico, MateriasEstado, detalleVacio } from '../../domain/entities/Progreso';

type CambiosEvento = Partial<Omit<EventoAcademico, 'id' | 'materiaId'>>;

export type Pendiente =
  | { tipo: 'materia'; id: string; estado: EstadoMateria; detalle: Omit<DetalleMateria, 'eventos'> }
  | { tipo: 'aprobada'; id: string } // "marcar todas": solo el estado, el resto de la fila queda
  | { tipo: 'evento-crear'; id: string; evento: EventoAcademico }
  | { tipo: 'evento-cambiar'; id: string; cambios: CambiosEvento }
  | { tipo: 'evento-borrar'; id: string };

const claveDe = (p: Pendiente) => (p.tipo === 'materia' || p.tipo === 'aprobada' ? `m:${p.id}` : `e:${p.id}`);

// Suma un cambio a la lista, combinándolo con el que ya hubiera de esa cosa.
export function sumar(lista: Pendiente[], nuevo: Pendiente): Pendiente[] {
  const clave = claveDe(nuevo);
  const previo = lista.find(p => claveDe(p) === clave);
  const resto = lista.filter(p => p !== previo);
  if (!previo) return [...resto, nuevo];

  if (nuevo.tipo === 'aprobada' && previo.tipo === 'materia') return [...resto, { ...previo, estado: 'aprobada' }];
  if (previo.tipo === 'evento-crear') {
    if (nuevo.tipo === 'evento-borrar') return resto; // nunca llegó a la base: no hay nada que borrar
    if (nuevo.tipo === 'evento-cambiar') return [...resto, { ...previo, evento: { ...previo.evento, ...nuevo.cambios } }];
  }
  if (previo.tipo === 'evento-cambiar' && nuevo.tipo === 'evento-cambiar') {
    return [...resto, { ...nuevo, cambios: { ...previo.cambios, ...nuevo.cambios } }];
  }
  return [...resto, nuevo];
}

export function aplicarAProgreso(
  copia: { materias: MateriasEstado; detalles: DetallesMaterias },
  pendientes: Pendiente[],
): { materias: MateriasEstado; detalles: DetallesMaterias } {
  const materias = { ...copia.materias };
  const detalles = { ...copia.detalles };
  for (const p of pendientes) {
    if (p.tipo === 'materia') {
      materias[p.id] = p.estado;
      detalles[p.id] = { ...p.detalle, eventos: [] };
    } else if (p.tipo === 'aprobada') {
      materias[p.id] = 'aprobada';
      detalles[p.id] ??= detalleVacio();
    }
  }
  return { materias, detalles };
}

export function aplicarAEventos(copia: EventoAcademico[], pendientes: Pendiente[]): EventoAcademico[] {
  let eventos = [...copia];
  for (const p of pendientes) {
    if (p.tipo === 'evento-crear') eventos = [...eventos.filter(e => e.id !== p.id), p.evento];
    else if (p.tipo === 'evento-cambiar') eventos = eventos.map(e => (e.id === p.id ? { ...e, ...p.cambios } : e));
    else if (p.tipo === 'evento-borrar') eventos = eventos.filter(e => e.id !== p.id);
  }
  return eventos;
}

const clave = (userId: string) => `copia:${userId}:pendientes`; // con el prefijo de las copias: se borra al cerrar sesión

export function leerPendientes(userId: string): Pendiente[] {
  try { return JSON.parse(localStorage.getItem(clave(userId)) ?? '[]') as Pendiente[]; } catch { return []; }
}

export function guardarPendientes(userId: string, lista: Pendiente[]): void {
  if (lista.length) localStorage.setItem(clave(userId), JSON.stringify(lista));
  else localStorage.removeItem(clave(userId));
}
