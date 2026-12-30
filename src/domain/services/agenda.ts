// Agenda: el horario semanal del alumno y lo que pasa en un día concreto.
// Funciones puras; las consumen el inicio, la pantalla Horario, la sidebar
// (badge "en clase") y el armado del cuatrimestre.

import { DetallesMaterias, EventoAcademico, TipoEvento } from '../entities/Progreso';
import { Materia } from '../entities/Materia';

export type Dia = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo';
export const DIAS: Dia[] = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export interface BloqueClase {
  id: string;
  materiaId: string;
  materia: string;
  dia: Dia;
  inicio: string;
  fin: string;
  comision: string | null; // null = horario cargado a mano
  cuatrimestre: '1' | '2' | 'A';
}

export interface ItemAgenda {
  kind: 'clase' | 'evento';
  materiaId: string;
  titulo: string;
  inicio: string | null;
  fin: string | null;
  tipo?: TipoEvento;
  cuatrimestre?: '1' | '2' | 'A';
  estado: 'pasado' | 'ahora' | 'proximo';
}

// 'YYYY-MM-DD' como fecha local. new Date('YYYY-MM-DD') es UTC y en
// Argentina cae el día anterior.
export function parseFechaLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function fechaISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const diaDeLaSemana = (d: Date): Dia => DIAS[(d.getDay() + 6) % 7]; // getDay(): 0 = domingo

export const nombreLimpio = (nombre: string) => nombre.replace(/\s*\([^)]*\)/g, '').trim();

const horaDe = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const vacio = (): Record<Dia, BloqueClase[]> =>
  Object.fromEntries(DIAS.map(d => [d, []])) as unknown as Record<Dia, BloqueClase[]>;

const diaValido = (texto: string): Dia | null => {
  const d = texto.split(' ')[0] as Dia;
  return DIAS.includes(d) ? d : null;
};

// "Viernes (1°C)" -> '1'; sin aclaración, null (vale la duración de la comisión).
export const cuatriDelDia = (nombre: string): '1' | '2' | null => (nombre.match(/\(([12])\s*[°º]\s*C\)/)?.[1] as '1' | '2' | undefined) ?? null;

const fueraDeCuatri = (c: '1' | '2' | 'A', cuatri: '1' | '2') => c !== 'A' && c !== cuatri;

export function construirHorarioSemanal(
  cursando: Materia[],
  detalles: DetallesMaterias,
  cuatri: '1' | '2'
): Record<Dia, BloqueClase[]> {
  const horario = vacio();

  for (const m of cursando) {
    const materia = nombreLimpio(m.name);
    const detalle = detalles[m.id];

    if (m.comisiones && m.comisiones.length > 0) {
      const comision = m.comisiones.find(c => c.id === detalle?.comision);
      if (!comision) continue;
      const c = (comision.duration ?? 'A') as '1' | '2' | 'A';
      if (fueraDeCuatri(c, cuatri)) continue;
      for (const d of comision.dias) {
        // Una anual puede cambiar de horario según el cuatrimestre: "Viernes (1°C)".
        const delDia = cuatriDelDia(d.nombre) ?? c;
        if (fueraDeCuatri(delDia, cuatri)) continue;
        const dia = diaValido(d.nombre);
        if (dia) horario[dia].push({ id: `${m.id}-${d.nombre}`, materiaId: m.id, materia, dia, inicio: d.inicio, fin: d.fin, comision: comision.id, cuatrimestre: delDia });
      }
    } else {
      for (const h of detalle?.horariosCustom ?? []) {
        const dur = h.duracion ?? 'Anual';
        const c = dur.includes('1º') ? '1' : dur.includes('2º') ? '2' : 'A';
        if (fueraDeCuatri(c, cuatri)) continue;
        const dia = diaValido(h.dia);
        if (dia) horario[dia].push({ id: `${m.id}-${h.id}`, materiaId: m.id, materia, dia, inicio: h.inicio, fin: h.fin, comision: null, cuatrimestre: c });
      }
    }
  }

  for (const d of DIAS) horario[d].sort((a, b) => a.inicio.localeCompare(b.inicio));
  return horario;
}

export function agendaDelDia(
  ahora: Date,
  horario: Record<Dia, BloqueClase[]>,
  eventos: EventoAcademico[],
  nombreDe: (materiaId: string) => string
): ItemAgenda[] {
  const hhmm = horaDe(ahora);
  const hoy = fechaISO(ahora);

  const clases: ItemAgenda[] = horario[diaDeLaSemana(ahora)].map(b => ({
    kind: 'clase',
    materiaId: b.materiaId,
    titulo: b.materia,
    inicio: b.inicio,
    fin: b.fin,
    cuatrimestre: b.cuatrimestre,
    estado: hhmm >= b.fin ? 'pasado' : hhmm >= b.inicio ? 'ahora' : 'proximo',
  }));

  const delDia: ItemAgenda[] = eventos
    .filter(e => e.fecha === hoy)
    .map(e => ({
      kind: 'evento',
      materiaId: e.materiaId,
      titulo: e.nombre || nombreDe(e.materiaId),
      inicio: e.hora,
      fin: null,
      tipo: e.tipo,
      estado: e.hora && e.hora < hhmm ? 'pasado' : 'proximo',
    }));

  return [...clases, ...delDia].sort((a, b) => {
    if (a.inicio === b.inicio) return 0;
    if (a.inicio === null) return -1;
    if (b.inicio === null) return 1;
    return a.inicio.localeCompare(b.inicio);
  });
}
