// Reemplaza a @sentry/nextjs en el bundle de SERVIDOR (ver turbopack.resolveAlias
// en next.config.ts). El SDK de Node no funciona en Cloudflare Workers (intenta
// compilar WebAssembly al cargar) y además duplicaba el tamaño del Worker,
// dejándolo por encima del límite del plan Free (3 MB comprimido).
// En el navegador se sigue usando el SDK real. Los errores de servidor van a
// los logs de Workers (Observability en el dashboard de Cloudflare).
// ponytail: sin Sentry de servidor; migrar a @sentry/cloudflare si hace falta.
export const captureException = (error: unknown) => console.error(error);
export const captureMessage = (mensaje: string) => console.warn(mensaje);
export const captureRequestError = (error: unknown) => console.error(error);
export const captureRouterTransitionStart = () => undefined;
export const init = () => undefined;
export const setUser = () => undefined;
export const startSpan = <T,>(_opciones: unknown, fn: () => T): T => fn();
