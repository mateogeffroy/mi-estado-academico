import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Regla del proyecto: nada de controles ni diálogos del navegador. Le
// quitan seriedad a la app y no se pueden estilar. Si este test falla,
// usá los componentes de src/components/ui.
// Se buscan sobre el archivo entero (no por línea) porque el JSX suele
// partir un elemento en varias líneas. `title=` solo cuenta en elementos
// HTML en minúscula: en un componente propio (<Modal title=...>) es una prop.
const PROHIBIDOS: [string, RegExp][] = [
  ['<select>', /<select\b/g],
  ['input nativo de fecha/hora/número', /type=["'](date|time|number)["']/g],
  ['alert()', /(?<![.\w])alert\(/g],
  ['confirm()', /(?<![.\w])confirm\(/g],
  ['prompt()', /(?<![.\w])prompt\(/g],
  ['tooltip nativo (title=)', /<[a-z][\w-]*\b[^<]*?\stitle=/g],
];

const sinComentarios = (codigo: string) =>
  codigo.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, '$1');

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap(nombre => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivos(ruta);
    return /\.tsx?$/.test(nombre) && !/\.test\.tsx?$/.test(nombre) ? [ruta] : [];
  });
}

describe('sin controles nativos del navegador', () => {
  it('no aparecen en app/ ni src/', () => {
    const hallazgos: string[] = [];
    for (const archivo of [...archivos('app'), ...archivos('src')]) {
      const codigo = sinComentarios(readFileSync(archivo, 'utf8'));
      for (const [nombre, patron] of PROHIBIDOS) {
        for (const m of codigo.matchAll(patron)) {
          const linea = codigo.slice(0, m.index! + m[0].length).split('\n').length;
          hallazgos.push(`${archivo}:${linea}: ${nombre}`);
        }
      }
    }
    expect(hallazgos).toEqual([]);
  });
});
