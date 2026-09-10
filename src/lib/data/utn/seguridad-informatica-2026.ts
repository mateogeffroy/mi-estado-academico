// Licenciatura en Seguridad Informática - Plan 2026.
// Fuente: Ordenanza UTN N° 2190 (diseño curricular) y N° 2191 (correlatividades).
// Las asignaturas compartidas con el resto de las carreras UTN (Análisis
// Matemático I, Álgebra, Inglés I y II) reutilizan los ids 'UTN-*' del
// catálogo, igual que el resto de los planes de esta facultad.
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
  { id: 'SEG-3', num: '03', name: 'Lógica y Estructuras Discretas', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-4', num: '04', name: 'Sistemas de Procesos de Negocios', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-5', num: '05', name: 'Arquitectura de Computadoras', hours: '4 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-6', num: '06', name: 'Algoritmos y Estructuras de Datos', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },

  // --- NIVEL 2 ---
  { id: 'SEG-7', num: '07', name: 'Sistemas Operativos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SEG-5'], correlAprobada: [] },
  { id: 'SEG-8', num: '08', name: 'Sintaxis y Semántica de los Lenguajes', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SEG-3', 'SEG-6'], correlAprobada: [] },
  { id: 'SEG-9', num: '09', name: 'Paradigmas de Programación', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['SEG-3', 'SEG-6'], correlAprobada: [] },
  { id: 'SEG-10', num: '10', name: 'Comunicación de Datos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: ['SEG-5'] },
  { id: 'UTN-ING1', num: '11', name: 'Inglés I', hours: '2 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-12', num: '12', name: 'Análisis de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 2, correlCursada: ['SEG-6', 'SEG-4'], correlAprobada: [] },

  // --- NIVEL 3 ---
  { id: 'SEG-13', num: '13', name: 'Diseño de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-9', 'SEG-12'], correlAprobada: ['SEG-6', 'SEG-4', 'UTN-ING1'] },
  { id: 'SEG-14', num: '14', name: 'Bases de Datos', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-8', 'SEG-12'], correlAprobada: ['SEG-3', 'SEG-6'] },
  { id: 'SEG-15', num: '15', name: 'Desarrollo de Software', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-9', 'SEG-12'], correlAprobada: ['SEG-3', 'SEG-6'] },
  { id: 'UTN-ING2', num: '16', name: 'Inglés II', hours: '2 hs/sem', duration: 'A', level: 3, correlCursada: ['UTN-ING1'], correlAprobada: [] },
  { id: 'SEG-17', num: '17', name: 'Seguridad en los Sistemas de Información', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-10', 'SEG-12'], correlAprobada: ['SEG-6', 'SEG-4', 'UTN-ING1'] },
  { id: 'SEG-18', num: '18', name: 'Criptografía y Seguridad Criptográfica', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-8', 'SEG-9'], correlAprobada: ['UTN-AM1', 'UTN-AGA'] },
  { id: 'SEG-19', num: '19', name: 'Ingeniería Social y Ética', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['SEG-12'], correlAprobada: ['SEG-4'] },

  // --- NIVEL 4 ---
  { id: 'SEG-20', num: '20', name: 'Redes de Datos', hours: '4 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-7', 'SEG-10'], correlAprobada: [] },
  { id: 'SEG-21', num: '21', name: 'Gestión y Gobierno de la Seguridad Informática', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-17', 'SEG-19'], correlAprobada: ['SEG-12'] },
  { id: 'SEG-22', num: '22', name: 'Seguridad en Infraestructura', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-14', 'SEG-15', 'UTN-ING2'], correlAprobada: ['SEG-10'] },
  { id: 'SEG-23', num: '23', name: 'Análisis Forense y Pericial', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['SEG-17', 'SEG-18', 'SEG-19'], correlAprobada: ['SEG-7', 'SEG-10', 'SEG-12'] },
  { id: 'SEG-24', num: '24', name: 'Electiva I', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  { id: 'SEG-25', num: '25', name: 'Electiva II', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  // Para rendirlo hay que tener aprobadas todas las asignaturas previas del
  // plan (Ord. 2191); acá sólo modelamos el régimen para cursarlo.
  { id: 'SEG-26', num: '26', name: 'Proyecto Final Integrador', hours: '5 hs/sem', duration: 'A', level: 4, correlCursada: ['UTN-ING2', 'SEG-18'], correlAprobada: ['SEG-12', 'SEG-13', 'SEG-15', 'SEG-17'] },
];

export const ELECTIVAS = {};

export const ALL = [...SUBJECTS];

export const getSubjectById = (id: string) => ALL.find((subject) => subject.id === id);
