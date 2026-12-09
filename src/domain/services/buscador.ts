export interface ItemBusqueda {
  id: string;
  tipo: 'materia' | 'examen' | 'seccion';
  titulo: string;
  detalle?: string;
  href: string;
}

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// 0 = el título empieza con la búsqueda, 1 = alguna palabra empieza con
// ella, 2 = la contiene en algún lado. Orden estable dentro de cada rango.
export function buscar(query: string, items: ItemBusqueda[], limite = 8): ItemBusqueda[] {
  const q = normalizar(query);
  if (!q) return [];
  const palabras = q.split(/\s+/);

  return items
    .map((item, i) => ({ item, i, t: normalizar(item.titulo) }))
    .filter(({ t }) => palabras.every(p => t.includes(p)))
    .map(x => ({ ...x, rango: x.t.startsWith(q) ? 0 : x.t.split(/\s+/).some(w => w.startsWith(palabras[0])) ? 1 : 2 }))
    .sort((a, b) => a.rango - b.rango || a.i - b.i)
    .slice(0, limite)
    .map(x => x.item);
}
