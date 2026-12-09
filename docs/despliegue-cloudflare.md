# Despliegue en Cloudflare (Workers Builds)

| Rama      | Entorno       | URL                                                    |
|-----------|---------------|--------------------------------------------------------|
| `main`    | producción    | `mi-estado-academico.mateogeffroy.workers.dev` (después `miestadoacademico.com.ar`) |
| `develop` | preview       | `develop-mi-estado-academico.mateogeffroy.workers.dev` |

Next corre en Cloudflare Workers con `@opennextjs/cloudflare`
(`open-next.config.ts`, `wrangler.jsonc`). Despliega **Workers Builds**, la
integración con Git del dashboard de Cloudflare: no hay GitHub Actions. En
cada push, Cloudflare corre `npm run cf:build` (tests + build). En `main`
publica la versión de producción; en `develop` sube una versión de preview
del mismo Worker con URL fija por rama. En los PR, Cloudflare publica el
estado del build como check en GitHub.

**Todas las versiones usan la base de producción** y comparten variables y
secrets. Regla: toda migración se aplica a producción antes de mergear a
`develop`, y no puede ser destructiva ni dejar sin funcionar algo de `main`.
Lo que hagan los testers en develop son datos reales.

## Probar el build de Cloudflare en local

```bash
npm run cf:preview   # build OpenNext + wrangler dev en http://localhost:8787
```

## Configuración en Cloudflare (una sola vez)

Workers & Pages > Create application > Import a repository > GitHub >
`mi-estado-academico`.

- Project name: `mi-estado-academico` (tiene que coincidir con `name` de
  `wrangler.jsonc`)
- Build command: `npm run cf:build`
- Deploy command: `npx wrangler deploy`
- Non-production branch deploy command: `npx wrangler versions upload`
- Root directory: `/`
- Production branch: `main`; builds for non-production branches: activado.
- **Build variables** (se inlinean en el bundle): `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SENTRY_DSN` (opcional) y, para
  subir source maps, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`.
- **Variables and Secrets del Worker** (runtime, Settings del Worker):
  `RESEND_API_KEY` como secret.

Después: en Supabase, Authentication > URL Configuration > Redirect URLs,
agregar `https://develop-mi-estado-academico.mateogeffroy.workers.dev/**` y
`https://mi-estado-academico.mateogeffroy.workers.dev/**`.

## Mudar el dominio (cuando todo ande)

Hoy el DNS lo resuelve Vercel (`ns1/ns2.vercel-dns.com`); el dominio está
registrado en NIC.ar.

1. Cloudflare > Add a site > `miestadoacademico.com.ar` (plan Free). Revisar
   que importe **todos** los registros, en especial los de mail (SPF, DKIM y
   los de Resend).
2. NIC.ar > Trámites > Delegaciones: reemplazar los nameservers de Vercel por
   los dos que indique Cloudflare.
3. Descomentar `routes` en `wrangler.jsonc` y pushear a `main`.
4. Quitar el dominio del proyecto en Vercel y desconectar su integración con
   GitHub. Activar Web Analytics en Cloudflare si se quiere reemplazar Vercel
   Analytics.

## Límites del plan Free

100.000 requests por día, 10 ms de CPU por request, Worker de hasta 3 MB
comprimido (hoy ~1,7 MB) y 3.000 minutos de build por mes. El plan Paid
(USD 5/mes) sube todo eso. Los archivos estáticos no cuentan como requests.

## Sentry

En el servidor, `@sentry/nextjs` se reemplaza por `src/lib/sentry-servidor.ts`
(alias en `next.config.ts`): el SDK de Node no funciona en Workers y además
duplicaba el tamaño del Worker. Los errores de servidor van a los logs de
Workers (Observability). En el navegador se usa el SDK real, con
`environment` = `production` en main y el nombre de la rama en previews.
