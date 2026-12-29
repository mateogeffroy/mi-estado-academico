-- Generado por scripts/sql-catalogo.ts. No editar a mano.
insert into planes (id, facultad_id, nombre, nombre_corto, anio_plan, datos, publicado) values ('utn-ia-2026', 'utn-frlp', 'Licenciatura en Inteligencia Artificial', 'Lic. en Inteligencia Artificial', 2026, $plan${
 "careerInfo": {
  "id": "utn-ia-2026",
  "universidad": "UTN FRLP",
  "nombre": "Licenciatura en Inteligencia Artificial",
  "plan": "Plan 2026",
  "tituloIntermedio": "No posee",
  "tituloFinal": "Licenciado/a en Inteligencia Artificial",
  "creditosTotales": 0,
  "prefijoMaterias": "IA-"
 },
 "SUBJECTS": [
  {
   "id": "UTN-AM1",
   "num": "01",
   "name": "Análisis Matemático I",
   "hours": "5 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "UTN-AGA",
   "num": "02",
   "name": "Álgebra y Geometría Analítica",
   "hours": "5 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "SIS-5",
   "num": "03",
   "name": "Lógica y Estructuras Discretas",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "SIS-8",
   "num": "04",
   "name": "Sistemas de Procesos de Negocios",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "SIS-7",
   "num": "05",
   "name": "Arquitectura de Computadoras",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "SIS-6",
   "num": "06",
   "name": "Algoritmos y Estructuras de Datos",
   "hours": "5 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "UTN-ING1",
   "num": "07",
   "name": "Inglés I",
   "hours": "2 hs/sem",
   "duration": "A",
   "level": 1,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "SIS-15",
   "num": "08",
   "name": "Sistemas Operativos",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [
    "SIS-7"
   ],
   "correlAprobada": []
  },
  {
   "id": "SIS-13",
   "num": "09",
   "name": "Sintaxis y Semántica de los Lenguajes",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [
    "SIS-5",
    "SIS-6"
   ],
   "correlAprobada": []
  },
  {
   "id": "SIS-14",
   "num": "10",
   "name": "Paradigmas de Programación",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [
    "SIS-5",
    "SIS-6"
   ],
   "correlAprobada": []
  },
  {
   "id": "SIS-21",
   "num": "11",
   "name": "Comunicación de Datos",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [],
   "correlAprobada": [
    "SIS-7"
   ]
  },
  {
   "id": "SIS-16",
   "num": "12",
   "name": "Análisis de Sistemas de Información",
   "hours": "6 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [
    "SIS-6",
    "SIS-8"
   ],
   "correlAprobada": []
  },
  {
   "id": "UTN-PYE",
   "num": "13",
   "name": "Probabilidad y Estadística",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 2,
   "correlCursada": [
    "UTN-AM1",
    "UTN-AGA"
   ],
   "correlAprobada": []
  },
  {
   "id": "SIS-19",
   "num": "14",
   "name": "Bases de Datos",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "SIS-13",
    "SIS-16"
   ],
   "correlAprobada": [
    "SIS-5",
    "SIS-6"
   ]
  },
  {
   "id": "SIS-20",
   "num": "15",
   "name": "Desarrollo de Software",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "SIS-14",
    "SIS-16"
   ],
   "correlAprobada": [
    "SIS-5",
    "SIS-6"
   ]
  },
  {
   "id": "SIS-23",
   "num": "16",
   "name": "Diseño de Sistemas de Información",
   "hours": "6 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "SIS-14",
    "SIS-16"
   ],
   "correlAprobada": [
    "UTN-ING1",
    "SIS-6",
    "SIS-8"
   ]
  },
  {
   "id": "SIS-31",
   "num": "17",
   "name": "Inteligencia Artificial",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [],
   "correlAprobada": [
    "UTN-PYE"
   ]
  },
  {
   "id": "UTN-ING2",
   "num": "18",
   "name": "Inglés II",
   "hours": "2 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "UTN-ING1"
   ],
   "correlAprobada": []
  },
  {
   "id": "IA-19",
   "num": "19",
   "name": "Aprendizaje Automático",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "SIS-14",
    "UTN-PYE"
   ],
   "correlAprobada": [
    "UTN-AM1",
    "UTN-AGA",
    "SIS-6"
   ]
  },
  {
   "id": "SIS-26",
   "num": "20",
   "name": "Redes de Datos",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 3,
   "correlCursada": [
    "SIS-15",
    "SIS-21"
   ],
   "correlAprobada": []
  },
  {
   "id": "SIS-32",
   "num": "21",
   "name": "Ciencia de Datos",
   "hours": "4 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [],
   "correlAprobada": [
    "UTN-PYE",
    "SIS-19"
   ]
  },
  {
   "id": "IA-22",
   "num": "22",
   "name": "Visión Artificial y Lenguaje Natural",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [],
   "correlAprobada": [
    "UTN-AM1",
    "UTN-AGA",
    "SIS-6",
    "SIS-14"
   ]
  },
  {
   "id": "IA-23",
   "num": "23",
   "name": "Aprendizaje Profundo",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [
    "SIS-31",
    "IA-19"
   ],
   "correlAprobada": []
  },
  {
   "id": "IA-24",
   "num": "24",
   "name": "Electiva I",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "IA-25",
   "num": "25",
   "name": "Electiva II",
   "hours": "3 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [],
   "correlAprobada": []
  },
  {
   "id": "IA-26",
   "num": "26",
   "name": "Trabajo Final Integrador",
   "hours": "5 hs/sem",
   "duration": "A",
   "level": 4,
   "correlCursada": [
    "SIS-31",
    "IA-19"
   ],
   "correlAprobada": [
    "SIS-16",
    "SIS-20",
    "SIS-23"
   ]
  }
 ],
 "ELECTIVAS": {}
}$plan$::jsonb, true)
  on conflict (id) do update set facultad_id = excluded.facultad_id, nombre = excluded.nombre, nombre_corto = excluded.nombre_corto, anio_plan = excluded.anio_plan, datos = excluded.datos;
