// "¿Qué nota necesito para promocionar?" Las condiciones cambian por
// universidad y por materia y no están en el catálogo, así que la regla la
// carga el alumno (ver src/lib/reglasPromocion.ts). Sin regla, no hay número.

export interface ReglaPromocion {
  promedio: number;
  minimoParcial: number;
}

export type ResultadoPromocion =
  | { estado: 'sin-regla' }
  | { estado: 'promociona' }
  | { estado: 'imposible' }
  | { estado: 'necesita'; nota: number };

// notas: una por parcial de la materia; null = todavía sin rendir.
export function notaNecesaria(regla: ReglaPromocion | null, notas: (number | null)[]): ResultadoPromocion {
  if (!regla) return { estado: 'sin-regla' };
  const rendidas = notas.filter((n): n is number => n !== null);
  if (rendidas.some(n => n < regla.minimoParcial)) return { estado: 'imposible' };

  const restantes = notas.length - rendidas.length;
  const suma = rendidas.reduce((a, n) => a + n, 0);

  if (restantes === 0) {
    return suma / notas.length >= regla.promedio ? { estado: 'promociona' } : { estado: 'imposible' };
  }

  const nota = Math.max(regla.minimoParcial, Math.ceil((regla.promedio * notas.length - suma) / restantes));
  return nota > 10 ? { estado: 'imposible' } : { estado: 'necesita', nota };
}
