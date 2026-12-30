// Copia en el dispositivo de lo último que se leyó de la base, por usuario,
// para mostrarla cuando no hay conexión.
const PREFIJO = 'copia:';

const clave = (userId: string, nombre: string) => `${PREFIJO}${userId}:${nombre}`;

// Supabase no tira excepción sin red: devuelve un error con "Failed to fetch"
// (Chrome), "NetworkError" (Firefox) o "Load failed" (Safari).
export function esFallaDeRed(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  const msj = e instanceof Error ? e.message : String(e);
  return /failed to fetch|networkerror|load failed|fetch failed/i.test(msj);
}

export function leerCopia<T>(userId: string, nombre: string): T | null {
  const guardada = localStorage.getItem(clave(userId, nombre));
  return guardada === null ? null : (JSON.parse(guardada) as T);
}

export function guardarCopia(userId: string, nombre: string, valor: unknown): void {
  try { localStorage.setItem(clave(userId, nombre), JSON.stringify(valor)); } catch { /* sin espacio: sigue sin copia */ }
}

export async function conCopia<T>(userId: string, nombre: string, traer: () => Promise<T>): Promise<T> {
  try {
    // Sin red ni se intenta: con la sesión vencida, cada consulta esperaría
    // ~30 s a que Supabase la renueve antes de fallar.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('Failed to fetch: sin conexión');
    const valor = await traer();
    guardarCopia(userId, nombre, valor);
    return valor;
  } catch (e) {
    const guardada = esFallaDeRed(e) ? localStorage.getItem(clave(userId, nombre)) : null;
    if (guardada === null) throw e;
    return JSON.parse(guardada) as T;
  }
}

// Al cerrar sesión no queda nada de esa cuenta en el dispositivo.
export function borrarCopias(): void {
  const claves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
  claves.filter(k => k.startsWith(PREFIJO)).forEach(k => localStorage.removeItem(k));
}
