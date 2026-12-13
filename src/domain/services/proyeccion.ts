import { getCuatrimestreActual } from '../../lib/data/calendario';

// "Si mantenés este ritmo, te recibís en…". El ritmo sale de ritmoReal (o,
// sin años cargados, de las materias en curso). El cuatrimestre en curso
// cuenta como el primero.
export function proyectarEgreso(restantes: number, ritmoPorCuatri: number, hoy: Date): { anio: number; cuatri: 1 | 2 } | null {
  if (ritmoPorCuatri <= 0) return null;
  const actual = Number(getCuatrimestreActual(hoy)) as 1 | 2;
  const extra = Math.max(Math.ceil(restantes / ritmoPorCuatri), 1) - 1; // cuatrimestres después del actual
  const indice = hoy.getFullYear() * 2 + (actual - 1) + extra;
  return { anio: Math.floor(indice / 2), cuatri: ((indice % 2) + 1) as 1 | 2 };
}

// Materias aprobadas por cuatrimestre en el año pasado y el actual (hasta el
// cuatrimestre en curso), según el año de aprobación de cada una. null si no
// hay ninguna aprobada con año en ese período.
export function ritmoReal(aniosAprobadas: (number | null | undefined)[], hoy: Date): number | null {
  const anio = hoy.getFullYear();
  const n = aniosAprobadas.filter(a => a === anio || a === anio - 1).length;
  if (!n) return null;
  return n / (2 + Number(getCuatrimestreActual(hoy)));
}
