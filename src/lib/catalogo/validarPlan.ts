// Revisa un plan antes de guardarlo desde el panel. Devuelve los errores en
// palabras; vacío = se puede guardar.
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

type M = { id?: unknown; name?: unknown; level?: unknown; correlCursada?: unknown; correlAprobada?: unknown; comisiones?: unknown };
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export function validarPlan(datos: unknown): string[] {
  const d = datos as { careerInfo?: { nombre?: unknown }; SUBJECTS?: unknown; ELECTIVAS?: unknown } | null;
  if (!d || typeof d !== 'object') return ['El plan está vacío o no es un objeto.'];
  const errores: string[] = [];
  if (typeof d.careerInfo?.nombre !== 'string' || !d.careerInfo.nombre.trim()) errores.push('Falta el nombre del plan.');
  if (!Array.isArray(d.SUBJECTS)) return [...errores, 'Faltan las materias (SUBJECTS).'];
  const electivas = d.ELECTIVAS && typeof d.ELECTIVAS === 'object' ? Object.values(d.ELECTIVAS as Record<string, unknown>) : [];
  const materias = [...d.SUBJECTS, ...electivas.flatMap(e => (Array.isArray(e) ? e : []))] as M[];

  const ids = new Set<string>();
  for (const m of materias) {
    const id = String(m.id ?? '');
    if (!id) { errores.push(`Hay una materia sin código (${String(m.name ?? 'sin nombre')}).`); continue; }
    if (ids.has(id)) errores.push(`'${id}' repetida: cada materia necesita un código único.`);
    ids.add(id);
    if (typeof m.name !== 'string' || !m.name.trim()) errores.push(`'${id}' no tiene nombre.`);
    if (m.level !== undefined && typeof m.level !== 'number') errores.push(`'${id}': el nivel tiene que ser un número.`);
    for (const c of Array.isArray(m.comisiones) ? m.comisiones : []) {
      for (const dia of Array.isArray(c?.dias) ? c.dias : []) {
        if (!HORA.test(dia?.inicio) || !HORA.test(dia?.fin) || dia.inicio >= dia.fin) {
          errores.push(`'${id}', comisión ${String(c?.id ?? '?')}: horario inválido (${String(dia?.inicio)}–${String(dia?.fin)}).`);
        }
      }
    }
  }

  const requisitos = new Map<string, string[]>();
  for (const m of materias) {
    const id = String(m.id ?? '');
    const pide = [...lista(m.correlCursada), ...lista(m.correlAprobada)];
    requisitos.set(id, pide);
    for (const r of pide) if (!ids.has(r)) errores.push(`'${id}' pide '${r}', que no está en el plan.`);
  }

  // Ciclos: DFS con colores (0 sin ver, 1 en curso, 2 listo).
  const color = new Map<string, number>();
  const visitar = (id: string, camino: string[]): string[] | null => {
    color.set(id, 1);
    for (const r of requisitos.get(id) ?? []) {
      if (color.get(r) === 1) return [...camino, id, r];
      if (!color.get(r) && requisitos.has(r)) { const c = visitar(r, [...camino, id]); if (c) return c; }
    }
    color.set(id, 2);
    return null;
  };
  for (const id of requisitos.keys()) {
    if (color.get(id)) continue;
    const ciclo = visitar(id, []);
    if (ciclo) { errores.push(`Hay un ciclo de correlativas: ${ciclo.slice(ciclo.indexOf(ciclo[ciclo.length - 1])).join(' → ')}.`); break; }
  }
  return errores;
}
