import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

// Workers Builds expone la rama en WORKERS_CI_BRANCH: main es producción,
// cualquier otra (develop) es preview. Sentry lo usa como "environment".
const rama = process.env.WORKERS_CI_BRANCH;
const entorno = rama === 'main' ? 'production' : rama || 'local';

const DOMINIOS = [
  { landing: '(?:www\\.)?miestadoacademico\\.com\\.ar', app: 'app.miestadoacademico.com.ar' },
  { landing: 'develop\\.miestadoacademico\\.com\\.ar', app: 'app-develop.miestadoacademico.com.ar' },
];
const RUTAS_APP = [
  '/login', '/onboarding', '/plan', '/horario', '/eventos', '/examenes', '/cuatrimestre', '/admin', '/admin/:path*',
  '/perfil', '/materia/:path*', '/auth/:path*',
];

const nextConfig: NextConfig = {
  typescript: {
    // Esto desactiva el chequeo estricto de TypeScript en el build de CI
    ignoreBuildErrors: true,
  },
  env: { NEXT_PUBLIC_ENTORNO: entorno },
  // El dominio principal es la landing y la app vive en app.* (en develop,
  // develop.* y app-develop.*). Las rutas de la app pedidas en el dominio
  // principal se mandan a la app con el mismo path, así no se rompen links
  // viejos. En localhost no aplica nada: la landing se ve en /presentacion.
  redirects: async () => [
    // Exámenes pasó a llamarse Eventos: los links viejos siguen andando.
    { source: '/examenes', destination: '/eventos', permanent: true },
    { source: '/roadmap', destination: '/cuatrimestre', permanent: true },
    ...DOMINIOS.flatMap(({ landing, app }) =>
      RUTAS_APP.map((ruta) => ({
        source: ruta,
        has: [{ type: 'host' as const, value: landing }],
        destination: `https://${app}${ruta}`,
        permanent: false,
      })),
    ),
  ],
  rewrites: async () => ({
    beforeFiles: DOMINIOS.map(({ landing }) => ({
      source: '/',
      has: [{ type: 'host' as const, value: landing }],
      destination: '/presentacion',
    })),
    afterFiles: [],
    fallback: [],
  }),
  turbopack: {
    resolveAlias: {
      // En servidor, Sentry es un stub (ver src/lib/sentry-servidor.ts).
      '@sentry/nextjs': { browser: '@sentry/nextjs', default: './src/lib/sentry-servidor.ts' },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Solo hace falta en el build de CI para subir source maps; en
  // local, sin token, el plugin simplemente no sube nada (no rompe el build).
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Proxea los eventos por una ruta propia (/monitoring) para que un
  // adblocker en el navegador del usuario no descarte los reportes.
  tunnelRoute: "/monitoring",
});
