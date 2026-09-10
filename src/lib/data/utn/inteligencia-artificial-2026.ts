// Licenciatura en Inteligencia Artificial - Plan 2026.
// Fuente: Ordenanza UTN N° 2188 (diseño curricular) y N° 2189 (correlatividades).
// Las asignaturas compartidas con el resto de las carreras UTN (Análisis
// Matemático I, Álgebra, Inglés I y II) reutilizan los ids 'UTN-*' del
// catálogo, igual que el resto de los planes de esta facultad.
// Sin comisiones: el plan es de Rectorado y todavía no hay horarios de cátedra.

export const careerInfo = {
  id: 'utn-ia-2026',
  universidad: 'UTN FRLP',
  nombre: 'Licenciatura en Inteligencia Artificial',
  plan: 'Plan 2026',
  tituloIntermedio: 'No posee',
  tituloFinal: 'Licenciado/a en Inteligencia Artificial',
  creditosTotales: 0,
};

export const SUBJECTS = [
  // --- NIVEL 1 ---
  { id: 'UTN-AM1', num: '01', name: 'Análisis Matemático I', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'UTN-AGA', num: '02', name: 'Álgebra y Geometría Analítica', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'IA-3', num: '03', name: 'Lógica y Estructuras Discretas', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'IA-4', num: '04', name: 'Sistemas de Procesos de Negocios', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'IA-5', num: '05', name: 'Arquitectura de Computadoras', hours: '4 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'IA-6', num: '06', name: 'Algoritmos y Estructuras de Datos', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'UTN-ING1', num: '07', name: 'Inglés I', hours: '2 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },

  // --- NIVEL 2 ---
  { id: 'IA-8', num: '08', name: 'Sistemas Operativos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['IA-5'], correlAprobada: [] },
  { id: 'IA-9', num: '09', name: 'Sintaxis y Semántica de los Lenguajes', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['IA-3', 'IA-6'], correlAprobada: [] },
  { id: 'IA-10', num: '10', name: 'Paradigmas de Programación', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['IA-3', 'IA-6'], correlAprobada: [] },
  { id: 'IA-11', num: '11', name: 'Comunicación de Datos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: ['IA-5'] },
  { id: 'IA-12', num: '12', name: 'Análisis de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 2, correlCursada: ['IA-6', 'IA-4'], correlAprobada: [] },
  { id: 'IA-13', num: '13', name: 'Probabilidad y Estadística', hours: '3 hs/sem', duration: 'A', level: 2, correlCursada: ['UTN-AM1', 'UTN-AGA'], correlAprobada: [] },

  // --- NIVEL 3 ---
  { id: 'IA-14', num: '14', name: 'Bases de Datos', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['IA-9', 'IA-12'], correlAprobada: ['IA-3', 'IA-6'] },
  { id: 'IA-15', num: '15', name: 'Desarrollo de Software', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['IA-10', 'IA-12'], correlAprobada: ['IA-3', 'IA-6'] },
  { id: 'IA-16', num: '16', name: 'Diseño de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 3, correlCursada: ['IA-10', 'IA-12'], correlAprobada: ['UTN-ING1', 'IA-6', 'IA-4'] },
  { id: 'IA-17', num: '17', name: 'Inteligencia Artificial', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: [], correlAprobada: ['IA-13'] },
  { id: 'UTN-ING2', num: '18', name: 'Inglés II', hours: '2 hs/sem', duration: 'A', level: 3, correlCursada: ['UTN-ING1'], correlAprobada: [] },
  { id: 'IA-19', num: '19', name: 'Aprendizaje Automático', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['IA-10', 'IA-13'], correlAprobada: ['UTN-AM1', 'UTN-AGA', 'IA-6'] },
  { id: 'IA-20', num: '20', name: 'Redes de Datos', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['IA-8', 'IA-11'], correlAprobada: [] },

  // --- NIVEL 4 ---
  { id: 'IA-21', num: '21', name: 'Ciencia de Datos', hours: '4 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: ['IA-13', 'IA-14'] },
  { id: 'IA-22', num: '22', name: 'Visión Artificial y Lenguaje Natural', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: ['UTN-AM1', 'UTN-AGA', 'IA-6', 'IA-10'] },
  { id: 'IA-23', num: '23', name: 'Aprendizaje Profundo', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['IA-17', 'IA-19'], correlAprobada: [] },
  { id: 'IA-24', num: '24', name: 'Electiva I', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  { id: 'IA-25', num: '25', name: 'Electiva II', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  // Para rendir el Trabajo Final Integrador hay que tener aprobadas todas las
  // asignaturas previas del plan (Ord. 2189); acá sólo modelamos el régimen
  // de correlatividades para cursarlo.
  { id: 'IA-26', num: '26', name: 'Trabajo Final Integrador', hours: '5 hs/sem', duration: 'A', level: 4, correlCursada: ['IA-17', 'IA-19'], correlAprobada: ['IA-12', 'IA-15', 'IA-16'] },
];

export const ELECTIVAS = {};

export const ALL = [...SUBJECTS];

export const getSubjectById = (id: string) => ALL.find((subject) => subject.id === id);
