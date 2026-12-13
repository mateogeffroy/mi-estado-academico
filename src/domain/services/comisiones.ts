// En la UTN cada comisión es de una carrera: la letra lo dice (S10, C11,
// Q11…). Algunos datos además la traen entre paréntesis: "S10 (Sistemas)".
const CARRERA_POR_LETRA: Record<string, string> = {
  S: 'Sistemas', C: 'Civil', E: 'Eléctrica', I: 'Industrial', M: 'Mecánica', Q: 'Química',
};

export function carreraDeComision(id: string): string {
  return CARRERA_POR_LETRA[id.trim()[0]?.toUpperCase()] ?? 'Otras';
}

// La carrera del alumno en los mismos términos. Las licenciaturas 2026
// cursan con las comisiones de Sistemas.
export function carreraPropia(careerId: string): string | null {
  const clave = careerId.split('-')[1];
  const mapa: Record<string, string> = {
    sistemas: 'Sistemas', ia: 'Sistemas', seginf: 'Sistemas', cienciadatos: 'Sistemas',
    civil: 'Civil', electrica: 'Eléctrica', industrial: 'Industrial', mecanica: 'Mecánica', quimica: 'Química',
  };
  return careerId.startsWith('utn-') ? mapa[clave] ?? null : null;
}

// Agrupa por carrera, la propia primero y el resto en orden alfabético.
export function agruparComisiones<T extends { id: string }>(comisiones: T[], propia: string | null): { carrera: string; comisiones: T[] }[] {
  const grupos = new Map<string, T[]>();
  for (const c of comisiones) {
    const carrera = carreraDeComision(c.id);
    grupos.set(carrera, [...(grupos.get(carrera) ?? []), c]);
  }
  return [...grupos.entries()]
    .map(([carrera, lista]) => ({ carrera, comisiones: lista }))
    .sort((a, b) => (a.carrera === propia ? -1 : b.carrera === propia ? 1 : a.carrera.localeCompare(b.carrera)));
}
