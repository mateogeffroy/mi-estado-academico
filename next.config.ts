import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

// Workers Builds expone la rama en WORKERS_CI_BRANCH: main es producción,
// cualquier otra (develop) es preview. Sentry lo usa como "environment".
const rama = process.env.WORKERS_CI_BRANCH;
const entorno = rama === 'main' ? 'production' : rama || 'local';

const nextConfig: NextConfig = {
  typescript: {
    // Esto desactiva el chequeo estricto de TypeScript en el build de CI
    ignoreBuildErrors: true,
  },
  env: { NEXT_PUBLIC_ENTORNO: entorno },
  // Exámenes pasó a llamarse Eventos: los links viejos siguen andando.
  redirects: async () => [{ source: '/examenes', destination: '/eventos', permanent: true }],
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
