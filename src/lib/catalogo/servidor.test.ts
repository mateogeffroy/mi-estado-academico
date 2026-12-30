import { afterEach, describe, expect, it, vi } from 'vitest';
import { conCache } from './servidor';

describe('conCache', () => {
  afterEach(() => vi.unstubAllGlobals());

  // workerd rechaza el Request de Next ("Invalid URL: [object Request]"):
  // la clave tiene que ser la URL como texto.
  it('usa la URL como texto de clave en la Cache API', async () => {
    const claves: unknown[] = [];
    const cache = { match: vi.fn(async (k: unknown) => { claves.push(k); return undefined; }), put: vi.fn(async (k: unknown) => { claves.push(k); }) };
    vi.stubGlobal('caches', { default: cache });
    const r = await conCache(new Request('https://x.test/api/catalogo'), async () => Response.json({ ok: true }));
    expect(r.status).toBe(200);
    expect(claves).toEqual(['https://x.test/api/catalogo', 'https://x.test/api/catalogo']);
  });
});
