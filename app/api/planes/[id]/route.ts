import * as Sentry from '@sentry/nextjs';
import { conCache, obtenerPlan } from '../../../../src/lib/catalogo/servidor';

// Un plan. Con ?v=<version del índice> la URL cambia al publicar, así que se
// cachea para siempre; sin v, un minuto.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const versionada = new URL(request.url).searchParams.has('v');
  return conCache(request, async () => {
    try {
      const plan = await obtenerPlan(id);
      if (!plan) return Response.json({ error: 'No existe ese plan' }, { status: 404 });
      return Response.json(plan, { headers: { 'Cache-Control': versionada ? 'public, max-age=31536000, immutable' : 'public, max-age=60' } });
    } catch (e) {
      Sentry.captureException(e);
      return Response.json({ error: 'No se pudo leer el plan' }, { status: 503 });
    }
  });
}
