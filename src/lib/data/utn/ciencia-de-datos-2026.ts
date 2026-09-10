// Licenciatura en Ciencia de Datos - Plan 2026.
// Fuente: Ordenanza UTN N° 2194 (diseño curricular) y N° 2195 (correlatividades).
// Las asignaturas compartidas con el resto de las carreras UTN (Análisis
// Matemático I y II, Álgebra, Inglés) reutilizan los ids 'UTN-*' del catálogo,
// igual que el resto de los planes de esta facultad.
// Sin comisiones: el plan es de Rectorado y todavía no hay horarios de cátedra.
//
// El nivel de cada asignatura sale de la tabla "6. PLAN DE ESTUDIO" de la Ord.
// 2194 (Arquitectura de Computadoras es de primer año); el cuadro de
// correlatividades de la Ord. 2195 la dibuja dentro del nivel II, pero esa
// tabla no es la que define el año de cursada.

export const careerInfo = {
  id: 'utn-cienciadatos-2026',
  universidad: 'UTN FRLP',
  nombre: 'Licenciatura en Ciencia de Datos',
  plan: 'Plan 2026',
  tituloIntermedio: 'No posee',
  tituloFinal: 'Licenciado/a en Ciencia de Datos',
  creditosTotales: 0,
};

export const SUBJECTS = [
  // --- NIVEL 1 ---
  { id: 'UTN-AM1', num: '01', name: 'Análisis Matemático I', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'UTN-AGA', num: '02', name: 'Álgebra y Geometría Analítica', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'CD-3', num: '03', name: 'Lógica y Estructuras Discretas', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'CD-4', num: '04', name: 'Algoritmos y Estructuras de Datos', hours: '5 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'UTN-ING1', num: '05', name: 'Inglés', hours: '2 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'CD-6', num: '06', name: 'Sistemas de Procesos de Negocios', hours: '3 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },
  { id: 'CD-7', num: '07', name: 'Arquitectura de Computadoras', hours: '4 hs/sem', duration: 'A', level: 1, correlCursada: [], correlAprobada: [] },

  // --- NIVEL 2 ---
  { id: 'UTN-AM2', num: '08', name: 'Análisis Matemático II', hours: '5 hs/sem', duration: 'A', level: 2, correlCursada: ['UTN-AM1', 'UTN-AGA'], correlAprobada: [] },
  { id: 'CD-9', num: '09', name: 'Sintaxis y Semántica de los Lenguajes', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['CD-3', 'CD-4'], correlAprobada: [] },
  { id: 'CD-10', num: '10', name: 'Paradigmas de Programación', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['CD-3', 'CD-4'], correlAprobada: [] },
  { id: 'CD-11', num: '11', name: 'Probabilidad y Estadística', hours: '3 hs/sem', duration: 'A', level: 2, correlCursada: ['UTN-AM1', 'UTN-AGA'], correlAprobada: [] },
  { id: 'CD-12', num: '12', name: 'Análisis de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 2, correlCursada: ['CD-4', 'CD-6'], correlAprobada: [] },
  { id: 'CD-13', num: '13', name: 'Sistemas Operativos', hours: '4 hs/sem', duration: 'A', level: 2, correlCursada: ['CD-7'], correlAprobada: [] },
  { id: 'CD-14', num: '14', name: 'Tecnología y Sociedad', hours: '2 hs/sem', duration: 'A', level: 2, correlCursada: [], correlAprobada: [] },

  // --- NIVEL 3 ---
  { id: 'CD-15', num: '15', name: 'Estadística Avanzada para Ciencia de Datos', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['UTN-AM2', 'CD-11'], correlAprobada: ['UTN-AM1', 'UTN-AGA'] },
  { id: 'CD-16', num: '16', name: 'Bases de Datos', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['CD-9', 'CD-12'], correlAprobada: ['CD-3', 'CD-4'] },
  { id: 'CD-17', num: '17', name: 'Diseño de Sistemas de Información', hours: '6 hs/sem', duration: 'A', level: 3, correlCursada: ['CD-10', 'CD-12'], correlAprobada: ['CD-4', 'UTN-ING1', 'CD-6'] },
  { id: 'CD-18', num: '18', name: 'Ética y Gobernanza de Datos', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['CD-14'], correlAprobada: ['CD-12'] },
  { id: 'CD-19', num: '19', name: 'Inteligencia Artificial', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: [], correlAprobada: ['CD-11', 'CD-12'] },
  { id: 'CD-20', num: '20', name: 'Aprendizaje Automático', hours: '3 hs/sem', duration: 'A', level: 3, correlCursada: ['CD-16'], correlAprobada: ['CD-11', 'CD-12'] },
  { id: 'CD-21', num: '21', name: 'Desarrollo de Software', hours: '4 hs/sem', duration: 'A', level: 3, correlCursada: ['CD-10', 'CD-12'], correlAprobada: ['CD-3', 'CD-4', 'CD-6'] },

  // --- NIVEL 4 ---
  { id: 'CD-22', num: '22', name: 'Ciencia de Datos', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['CD-15'], correlAprobada: ['CD-11', 'CD-12'] },
  { id: 'CD-23', num: '23', name: 'Seguridad en los Sistemas de Información', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['CD-16'], correlAprobada: ['CD-12', 'CD-13'] },
  { id: 'CD-24', num: '24', name: 'Investigación Operativa', hours: '4 hs/sem', duration: 'A', level: 4, correlCursada: ['CD-11'], correlAprobada: ['UTN-AM2'] },
  { id: 'CD-25', num: '25', name: 'Infraestructura para Ciencia de Datos', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: ['CD-16'], correlAprobada: ['CD-13'] },
  { id: 'CD-26', num: '26', name: 'Visualización y Comunicación de Datos', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: ['CD-11', 'CD-16'] },
  { id: 'CD-27', num: '27', name: 'Electiva I', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  { id: 'CD-28', num: '28', name: 'Electiva II', hours: '3 hs/sem', duration: 'A', level: 4, correlCursada: [], correlAprobada: [] },
  // Para rendirlo hay que tener aprobadas todas las asignaturas previas del
  // plan (Ord. 2195); acá sólo modelamos el régimen para cursarlo.
  { id: 'CD-29', num: '29', name: 'Trabajo Final Integrador', hours: '4 hs/sem', duration: 'A', level: 4, correlCursada: ['CD-17', 'CD-18'], correlAprobada: ['CD-12', 'CD-15', 'CD-16'] },
];

export const ELECTIVAS = {};

export const ALL = [...SUBJECTS];

export const getSubjectById = (id: string) => ALL.find((subject) => subject.id === id);
