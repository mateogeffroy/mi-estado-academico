import { ReglaPromocion } from '../domain/services/promocion';

// Por ahora la regla vive en el navegador: es una preferencia del alumno y
// no justificaba una tabla nueva (decisión del dueño: base mínima, evaluar
// con el uso). Si se pierde, se vuelve a cargar en un clic.
const KEY = 'reglasPromocion';

// Solo precargan el formulario. Valores habituales, no oficiales.
export const REGLA_SUGERIDA: Record<string, ReglaPromocion> = {
  UTN: { promedio: 8, minimoParcial: 6 },
  UNLP: { promedio: 7, minimoParcial: 6 },
};

export function leerReglas(): Record<string, ReglaPromocion> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function guardarRegla(materiaId: string, regla: ReglaPromocion): void {
  localStorage.setItem(KEY, JSON.stringify({ ...leerReglas(), [materiaId]: regla }));
}
