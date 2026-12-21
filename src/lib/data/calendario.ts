export type TipoInhabil = 'feriado' | 'finales' | 'paro';

// Calendario de UTN-FRLP: el 1º cuatrimestre va de abril a julio y el 2º de
// agosto a marzo del año siguiente (incluye las mesas de diciembre a marzo).
// A futuro esto podría salir de un calendario académico configurable por carrera.
export const getCuatrimestreActual = (fecha: Date = new Date()): '1' | '2' => {
  const mes = fecha.getMonth() + 1;
  return mes >= 4 && mes <= 7 ? '1' : '2';
};

// Año lectivo: de enero a marzo sigue siendo el 2º cuatrimestre del año anterior.
export const anioLectivo = (fecha: Date = new Date()): number =>
  fecha.getMonth() < 3 ? fecha.getFullYear() - 1 : fecha.getFullYear();

// Receso (diciembre a marzo): ya no se cursa, se arma el año que viene.
export const enReceso = (fecha: Date = new Date()): boolean => {
  const mes = fecha.getMonth() + 1;
  return mes === 12 || mes <= 3;
};

// Año del próximo cuatrimestre `c` que se puede armar desde `hoy`: en el
// receso, los dos son del año siguiente; durante el 2º, el 1º es del siguiente.
export const anioDelCuatri = (c: '1' | '2', hoy: Date = new Date()): number => {
  const base = anioLectivo(hoy);
  if (enReceso(hoy)) return base + 1;
  return getCuatrimestreActual(hoy) === '2' && c === '1' ? base + 1 : base;
};

// El cuatrimestre que conviene armar: en el receso, el 1º del año que viene.
export const cuatriParaArmar = (hoy: Date = new Date()): '1' | '2' => (enReceso(hoy) ? '1' : getCuatrimestreActual(hoy));

export interface DiaInhabil {
  fecha: string; 
  motivo: string;
  tipo: TipoInhabil;
}

// 🇦🇷 FERIADOS NACIONALES (Comunes a todos los usuarios, sea UTN o UNLP)
export const FERIADOS_NACIONALES: DiaInhabil[] = [
  { fecha: '2026-03-23', motivo: 'Feriado puente', tipo: 'feriado' },
  { fecha: '2026-03-24', motivo: 'Día Nacional de la Memoria', tipo: 'feriado' },
  { fecha: '2026-04-02', motivo: 'Día del Veterano y de los Caídos', tipo: 'feriado' },
  { fecha: '2026-04-03', motivo: 'Viernes Santo', tipo: 'feriado' },
  { fecha: '2026-05-01', motivo: 'Día del Trabajador', tipo: 'feriado' },
  { fecha: '2026-05-25', motivo: 'Revolución de Mayo', tipo: 'feriado' },
  { fecha: '2026-06-15', motivo: 'Inmortalidad Gral. Güemes', tipo: 'feriado' },
  { fecha: '2026-06-20', motivo: 'Inmortalidad Gral. Belgrano', tipo: 'feriado' },
  { fecha: '2026-07-09', motivo: 'Día de la Independencia', tipo: 'feriado' },
  { fecha: '2026-07-10', motivo: 'Feriado puente', tipo: 'feriado' },
  { fecha: '2026-08-17', motivo: 'Inmortalidad Gral. San Martín', tipo: 'feriado' },
  { fecha: '2026-10-12', motivo: 'Día de la Diversidad Cultural', tipo: 'feriado' },
  { fecha: '2026-11-23', motivo: 'Día de la Soberanía Nacional', tipo: 'feriado' },
  { fecha: '2026-12-07', motivo: 'Feriado puente', tipo: 'feriado' },
  { fecha: '2026-12-08', motivo: 'Inmaculada Concepción', tipo: 'feriado' },
  { fecha: '2026-12-25', motivo: 'Navidad', tipo: 'feriado' },
];

// ⚙️ CALENDARIO ACADÉMICO UTN FRLP
export const CALENDARIO_UTN: DiaInhabil[] = [
  // Exámenes y Días Institucionales
  { fecha: '2026-04-22', motivo: '1º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-05-02', motivo: 'Día del Docente Universitario', tipo: 'feriado' },
  { fecha: '2026-05-19', motivo: 'Jornada de formación profesional', tipo: 'finales' },
  { fecha: '2026-05-20', motivo: 'Jornada de formación profesional', tipo: 'finales' },
  { fecha: '2026-05-21', motivo: 'Jornada de formación profesional', tipo: 'finales' },
  { fecha: '2026-05-27', motivo: '2º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-06-16', motivo: '3º Turno Examen Final', tipo: 'finales' },
  
  // Receso Invernal Universitario
  { fecha: '2026-07-20', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-21', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-22', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-23', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-24', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-27', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-28', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-29', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-30', motivo: 'Receso Invernal', tipo: 'feriado' },
  { fecha: '2026-07-31', motivo: 'Receso Invernal', tipo: 'feriado' },

  { fecha: '2026-08-07', motivo: '4º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-08-19', motivo: 'Día de la UTN', tipo: 'feriado' },
  
  { fecha: '2026-09-21', motivo: 'Día del Estudiante', tipo: 'feriado' },
  { fecha: '2026-09-22', motivo: 'Semana del Estudiante', tipo: 'feriado' },
  { fecha: '2026-09-23', motivo: 'Semana del Estudiante', tipo: 'feriado' },
  { fecha: '2026-09-24', motivo: 'Día de la Facultad (FRLP)', tipo: 'feriado' },
  
  { fecha: '2026-09-25', motivo: '5º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-10-13', motivo: '6º Turno Examen Final', tipo: 'finales' },
  
  { fecha: '2026-11-19', motivo: 'Aniversario de La Plata', tipo: 'feriado' },
  { fecha: '2026-11-26', motivo: 'Día del Trabajador No Docente', tipo: 'feriado' },
  
  // Semana de 7mo Turno
  { fecha: '2026-12-14', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-15', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-16', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-17', motivo: '7º Turno Examen Final', tipo: 'finales' },
  { fecha: '2026-12-18', motivo: '7º Turno Examen Final', tipo: 'finales' },
];

// 🧠 FUNCIÓN INTELIGENTE: Devuelve el calendario según la carrera
export const getInhabiles = (careerId: string): DiaInhabil[] => {
  const inhabiles = [...FERIADOS_NACIONALES];

  // Si la carrera empieza con 'utn', sumamos el calendario de la UTN
  if (careerId?.startsWith('utn')) {
    inhabiles.push(...CALENDARIO_UTN);
  }
  
  // A FUTURO: Si la carrera es de UNLP Informática, sumamos sus feriados
  // else if (careerId?.startsWith('unlp-info')) {
  //   inhabiles.push(...CALENDARIO_UNLP_INFO);
  // }

  return inhabiles;
};