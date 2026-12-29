import { Facultad, Indice } from './tipos';

// Sin tildes, en minúscula y con la puntuación como espacio ('UTN-FRLP' = 'utn frlp').
const normalizar = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ');
// Palabras que no ayudan a encontrar: 'Facultad Regional de La Plata'.
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'en']);

// Facultades donde aparece cada palabra del texto, en el nombre, la ciudad,
// los apodos o la universidad. ponytail: filtra en el navegador sobre el
// índice entero; si las facultades pasan de unos cientos, buscar en la base.
export function buscarFacultades(texto: string, indice: Indice): Facultad[] {
  const palabras = normalizar(texto).split(/\s+/).filter(p => p && !VACIAS.has(p));
  const unis = new Map(indice.universidades.map(u => [u.id, u]));
  return indice.facultades.filter(f => {
    const u = unis.get(f.universidad_id);
    const pajar = normalizar([f.nombre, f.ciudad ?? '', ...f.apodos, u?.nombre ?? '', u?.sigla ?? ''].join(' '));
    return palabras.every(p => pajar.includes(p));
  });
}
