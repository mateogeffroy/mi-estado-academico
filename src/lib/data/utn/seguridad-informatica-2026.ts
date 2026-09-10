// Licenciatura en Seguridad Informática - Plan 2026.
// Fuente: Ordenanza UTN N° 2190 (diseño curricular) y N° 2191 (correlatividades).
//
// Los ids no son propios de la carrera cuando la materia ya existe en otro
// plan de la facultad: el Anexo II de la Ord. 2191 declara equivalencia con
// las asignaturas de Ingeniería en Sistemas (Ord. 1877) y el Anexo III
// declara homogéneas a las básicas de toda la UTN. Por eso Lógica reusa
// 'SIS-5', Inglés I reusa 'UTN-ING1', etc.: es lo que hace que aprobar una
// materia en Sistemas la muestre aprobada acá.
// Sólo llevan prefijo 'SEG-' las materias exclusivas de esta carrera. Ojo con
// 'Seguridad en los Sistemas de Información': existe con el mismo nombre en
// Sistemas ('SIS-35'), pero el Anexo II NO le da equivalencia, así que va
// como materia propia.
//
// Sin comisiones: el plan es de Rectorado y todavía no hay horarios de cátedra.

export const careerInfo = {
  id: 'utn-seginf-2026',
  universidad: 'UTN FRLP',
  nombre: 'Licenciatura en Seguridad Informática',
  plan: 'Plan 2026',
  tituloIntermedio: 'No posee',
  tituloFinal: 'Licenciado/a en Seguridad Informática',
  creditosTotales: 0,
};

export const SUBJECTS = [
  // --- NIVEL 1 ---
  { id: 'UTN-AM1', num: '01', name: 'Análisis Matemático I', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'UTN-AGA', num: '02', name: 'Álgebra y Geometría Analítica', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SIS-5', num: '03', name: 'Lógica y Estructuras Discretas', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SIS-8', num: '04', name: 'Sistemas de Procesos de Negocios', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SIS-7', num: '05', name: 'Arquitectura de Computadoras', hours: '4 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SIS-6', num: '06', name: 'Algoritmos y Estructuras de Datos', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },

  // --- NIVEL 2 ---
  { id: 'SIS-15', num: '07', name: 'Sistemas Operativos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SIS-7'], correlAprobada: [] },
  { id: 'SIS-13', num: '08', name: 'Sintaxis y Semántica de los Lenguajes', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SIS-5', 'SIS-6'], correlAprobada: [] },
  { id: 'SIS-14', num: '09', name: 'Paradigmas de Programación', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SIS-5', 'SIS-6'], correlAprobada: [] },
  { id: 'SIS-21', num: '10', name: 'Comunicación de Datos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: ['SIS-7'] },
  { id: 'UTN-ING1', num: '11', name: 'Inglés I', hours: '2 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: [] },
  { id: 'SIS-16', num: '12', name: 'Análisis de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 2, correlCursada: ['SIS-6', 'SIS-8'], correlAprobada: [] },

  // --- NIVEL 3 ---
  { id: 'SIS-23', num: '13', name: 'Diseño de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-14', 'SIS-16'], correlAprobada: ['SIS-6', 'SIS-8', 'UTN-ING1'] },
  { id: 'SIS-19', num: '14', name: 'Bases de Datos', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-13', 'SIS-16'], correlAprobada: ['SIS-5', 'SIS-6'] },
  { id: 'SIS-20', num: '15', name: 'Desarrollo de Software', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-14', 'SIS-16'], correlAprobada: ['SIS-5', 'SIS-6'] },
  { id: 'UTN-ING2', num: '16', name: 'Inglés II', hours: '2 hs/sem', duration: 'A', level: 3, correlCursada: ['UTN-ING1'], correlAprobada: [] },
  { id: 'SEG-17', num: '17', name: 'Seguridad en los Sistemas de Información', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-21', 'SIS-16'], correlAprobada: ['SIS-6', 'SIS-8', 'UTN-ING1'] },
  { id: 'SEG-18', num: '18', name: 'Criptografía y Seguridad Criptográfica', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-13', 'SIS-14'], correlAprobada: ['UTN-AM1', 'UTN-AGA'] },
  { id: 'SEG-19', num: '19', name: 'Ingeniería Social y Ética', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SIS-16'], correlAprobada: ['SIS-8'] },

  // --- NIVEL 4 ---
  { id: 'SIS-26', num: '20', name: 'Redes de Datos', hours: '4 hs/sem', duration: 'A', level: 4, correlCursada: ['SIS-15', 'SIS-21'], correlAprobada: [] },
  { id: 'SEG-21', num: '21', name: 'Gestión y Gobierno de la Seguridad Informática', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-17', 'SEG-19'], correlAprobada: ['SIS-16'] },
  { id: 'SEG-22', num: '22', name: 'Seguridad en Infraestructura', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SIS-19', 'SIS-20', 'UTN-ING2'], correlAprobada: ['SIS-21'] },
  { id: 'SEG-23', num: '23', name: 'Análisis Forense y Pericial', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-17', 'SEG-18', 'SEG-19'], correlAprobada: ['SIS-15', 'SIS-21', 'SIS-16'] },
  { id: 'SEG-24', num: '24', name: 'Electiva I', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-25', num: '25', name: 'Electiva II', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  // Para rendirlo hay que tener aprobadas todas las asignaturas previas del
  // plan (Ord. 2191); acá sólo modelamos el régimen para cursarlo.
  { id: 'SEG-26', num: '26', name: 'Proyecto Final Integrador', hours: '5 hs/sem', duration: 'A', level: 4, correlCursada: ['UTN-ING2', 'SEG-18'], correlAprobada: ['SIS-16', 'SIS-23', 'SIS-20', 'SEG-17'] },
];

export const ELECTIVAS = {};

export const ALL = [...SUBJECTS];

export const getSubjectById = (id: string) => ALL.find((subject) => subject.id === id);
