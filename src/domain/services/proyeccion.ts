import { getCuatrimestreActual } from '../../lib/data/calendario';

// "Si mantenés este ritmo, te recibís en…". El ritmo es cuántas materias
// cursás por cuatrimestre; no hay fechas de aprobación guardadas para algo
// más fino. El cuatrimestre en curso cuenta como el primero.
export function proyectarEgreso(restantes: number, ritmoPorCuatri: number, hoy: Date): { anio: number; cuatri: 1 | 2 } | null {
  if (ritmoPorCuatri <= 0) return null;
  const actual = Number(getCuatrimestreActual(hoy)) as 1 | 2;
  const extra = Math.max(Math.ceil(restantes / ritmoPorCuatri), 1) - 1; // cuatrimestres después del actual
  const indice = hoy.getFullYear() * 2 + (actual - 1) + extra;
  return { anio: Math.floor(indice / 2), cuatri: ((indice % 2) + 1) as 1 | 2 };
}
