import { getCuatrimestreActual } from '../../lib/data/calendario';

// "Si mantenés este ritmo, te recibís en…". El ritmo sale de ritmoAnual / 2
// (o, sin años cargados, de las materias en curso). El cuatrimestre en curso
// cuenta como el primero.
export function proyectarEgreso(restantes: number, ritmoPorCuatri: number, hoy: Date): { anio: number; cuatri: 1 | 2 } | null {
  if (ritmoPorCuatri <= 0) return null;
  const actual = Number(getCuatrimestreActual(hoy)) as 1 | 2;
  const extra = Math.max(Math.ceil(restantes / ritmoPorCuatri), 1) - 1; // cuatrimestres después del actual
  const indice = hoy.getFullYear() * 2 + (actual - 1) + extra;
  return { anio: Math.floor(indice / 2), cuatri: ((indice % 2) + 1) as 1 | 2 };
}

export interface Aprobada { anio?: number | null; nota?: number | null }
export interface ResumenAnio { anio: number; cantidad: number; promedio: number | null }

// Aprobadas y promedio de nota por año, desde el primer año con una aprobada
// hasta el actual. Los años sin aprobadas aparecen con 0; las sin año no cuentan.
export function aprobadasPorAnio(aprobadas: Aprobada[], hoy: Date): ResumenAnio[] {
  const actual = hoy.getFullYear();
  const conAnio = aprobadas.filter(a => a.anio && a.anio <= actual);
  if (!conAnio.length) return [];
  const primero = Math.min(...conAnio.map(a => a.anio!));
  return Array.from({ length: actual - primero + 1 }, (_, i) => {
    const delAnio = conAnio.filter(a => a.anio === primero + i);
    const notas = delAnio.map(a => a.nota).filter((n): n is number => !!n);
    return { anio: primero + i, cantidad: delAnio.length, promedio: notas.length ? notas.reduce((x, y) => x + y, 0) / notas.length : null };
  });
}

// Materias aprobadas por año en toda la carrera. El año en curso cuenta solo
// lo transcurrido: medio año en el 1º cuatrimestre, entero en el 2º.
export function ritmoAnual(porAnio: ResumenAnio[], hoy: Date): number | null {
  const total = porAnio.reduce((n, a) => n + a.cantidad, 0);
  if (!total) return null;
  return total / (porAnio.length - 1 + Number(getCuatrimestreActual(hoy)) / 2);
}
