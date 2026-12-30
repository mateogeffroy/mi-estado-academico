// Estado de avance de un usuario sobre el catálogo de materias.

export type EstadoMateria = 'available' | 'disabled' | 'cursando' | 'cursada' | 'aprobada';

export interface HorarioCustom {
  id: string;
  dia: string;
  inicio: string;
  fin: string;
  duracion?: string;
}

export type TipoEvento = 'parcial' | 'final' | 'recuperatorio' | 'entrega' | 'otro';

export interface EventoAcademico {
  id: string;
  materiaId: string;
  nombre: string;
  tipo: TipoEvento;
  fecha: string; // YYYY-MM-DD
  hora: string | null; // HH:MM; los eventos viejos no tienen
  nota: number | null; // 1-10, solo exámenes ya rendidos
}

export interface DetalleMateria {
  notaFinal: number | null;
  dificultad: number | null;
  comision: string | null;
  horariosCustom: HorarioCustom[];
  eventos: EventoAcademico[];
  anioAprobada?: number | null; // año en que se aprobó; se pone solo al marcarla y se puede corregir
  recursando?: boolean; // cursada que se vuelve a cursar: sigue 'cursada' pero cuenta como en curso
}

export function detalleVacio(): DetalleMateria {
  return { notaFinal: null, dificultad: null, comision: null, horariosCustom: [], eventos: [], anioAprobada: null, recursando: false };
}

// materiaId -> estado
export type MateriasEstado = Record<string, EstadoMateria>;

// Lo que ve el alumno: una cursada que se está recursando se muestra como
// "cursando". Solo para pantalla; las correlativas siguen usando el estado real.
export function estadosVisibles(materias: MateriasEstado, detalles: Record<string, { recursando?: boolean } | undefined>): MateriasEstado {
  const out = { ...materias };
  for (const [id, e] of Object.entries(materias)) if (e === 'cursada' && detalles[id]?.recursando) out[id] = 'cursando';
  return out;
}
// materiaId -> detalle
export type DetallesMaterias = Record<string, DetalleMateria>;

export interface EstadisticasCarrera {
  aprobadas: number;
  cursadas: number;
  cursando: number;
  porcentaje: number;
  promedio: number;
  totalMaterias: number;
}
