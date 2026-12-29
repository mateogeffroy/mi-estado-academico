import * as Sentry from '@sentry/nextjs';
import { conCache, obtenerIndice } from '../../../src/lib/catalogo/servidor';

// Índice de lo publicado. Se cachea un minuto: publicar un plan se ve como
// mucho 60 s después.
export async function GET(request: Request) {
  return conCache(request, async () => {
    try {
      return Response.json(await obtenerIndice(), { headers: { 'Cache-Control': 'public, max-age=60' } });
    } catch (e) {
      Sentry.captureException(e);
      return Response.json({ error: 'No se pudo leer el catálogo' }, { status: 503 });
    }
  });
}
