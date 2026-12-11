// Universidades y carreras que se pueden elegir (onboarding, perfil, login).
export const UNIVERSIDADES = [
  { id: 'utn', name: 'UTN (FRLP)' },
  { id: 'unlp', name: 'UNLP' }
];

export const CARRERAS_POR_UNI: Record<string, { id: string, name: string }[]> = {
  'utn': [
    { id: 'utn-sistemas-2023', name: 'Ingeniería en Sistemas de Información (Plan 2023)' },
    { id: 'utn-civil-2023', name: 'Ingeniería Civil (Plan 2023)' },
    { id: 'utn-industrial-2008', name: 'Ingeniería Industrial (Plan 2008)' },
    { id: 'utn-mecanica-2023', name: 'Ingeniería Mecánica (Plan 2023)' },
    { id: 'utn-quimica-2008', name: 'Ingeniería Química (Plan 2008)' },
    { id: 'utn-electrica-2023', name: 'Ingeniería Eléctrica (Plan 2023)' },
    { id: 'utn-ia-2026', name: 'Licenciatura en Inteligencia Artificial (Plan 2026)' },
    { id: 'utn-seginf-2026', name: 'Licenciatura en Seguridad Informática (Plan 2026)' },
    { id: 'utn-cienciadatos-2026', name: 'Licenciatura en Ciencia de Datos (Plan 2026)' },
  ],
  'unlp': [
    { id: 'unlp-apu-2021', name: 'Analista Programador Universitario (Plan 2021)' },
    { id: 'unlp-sistemas-2021', name: 'Licenciatura en Sistemas (Plan 2021)' },
    { id: 'unlp-informatica-2021', name: 'Licenciatura en Informática (Plan 2021)' },
    { id: 'unlp-psicologia-2012', name: 'Licenciatura y Profesorado en Psicología (Plan 2012)' },
    { id: 'unlp-computacion-2024', name: 'Ingeniería en Computación (Plan 2024)' },
    { id: 'unlp-sonido-2023', name: 'Tecnicatura Universitaria en Sonido y Grabación (Plan 2019)' },
  ]
};

export const nombreCarrera = (id: string) =>
  Object.values(CARRERAS_POR_UNI).flat().find(c => c.id === id)?.name ?? id;
