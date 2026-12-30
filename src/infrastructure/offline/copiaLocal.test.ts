import { beforeEach, describe, expect, it } from 'vitest';
import { borrarCopias, conCopia } from './copiaLocal';

// localStorage mínimo en memoria (los tests corren en Node, sin navegador).
const datos = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => datos.get(k) ?? null,
  setItem: (k: string, v: string) => { datos.set(k, v); },
  removeItem: (k: string) => { datos.delete(k); },
  clear: () => datos.clear(),
  key: (i: number) => [...datos.keys()][i] ?? null,
  get length() { return datos.size; },
} as Storage;

describe('conCopia', () => {
  beforeEach(() => localStorage.clear());

  it('con red devuelve lo de la base y guarda la copia', async () => {
    expect(await conCopia('u1', 'progreso', async () => ({ a: 1 }))).toEqual({ a: 1 });
    expect(await conCopia('u1', 'progreso', async () => { throw new Error('TypeError: Failed to fetch'); })).toEqual({ a: 1 });
  });

  it('sin copia, la falla de red sigue siendo un error', async () => {
    await expect(conCopia('u1', 'eventos', async () => { throw new Error('Load failed'); })).rejects.toThrow('Load failed');
  });

  it('un error que no es de red no se tapa con la copia', async () => {
    await conCopia('u1', 'progreso', async () => [1]);
    await expect(conCopia('u1', 'progreso', async () => { throw new Error('permission denied'); })).rejects.toThrow('permission denied');
  });

  it('la copia es de cada usuario y se borra al cerrar sesión', async () => {
    await conCopia('u1', 'progreso', async () => 'de u1');
    await expect(conCopia('u2', 'progreso', async () => { throw new Error('Failed to fetch'); })).rejects.toThrow();
    borrarCopias();
    await expect(conCopia('u1', 'progreso', async () => { throw new Error('Failed to fetch'); })).rejects.toThrow();
  });
});
