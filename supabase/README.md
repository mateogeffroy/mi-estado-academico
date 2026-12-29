# Base de datos

El esquema vive versionado en `supabase/migrations/*.sql`. Nunca se edita el
esquema a mano desde el dashboard de Supabase: todo cambio es una migración
nueva.

## Desarrollo local

Requiere [Docker](https://docs.docker.com/get-docker/) corriendo.

```bash
npx supabase start   # levanta Postgres + Auth + API local, la primera vez baja las imágenes
npx supabase db reset # aplica todas las migraciones + supabase/catalogo/sql/*.sql desde cero
npx supabase stop     # apaga el stack local
```

`supabase db reset` corre después de cada migración nueva y cada vez que se
regenera el SQL del catálogo. La URL/keys del stack local las imprime
`supabase start` (no son las de producción).

### Correr la app contra la base local

`.env` apunta a producción. Para no tocarla, creá `.env.local` (Next lo
prioriza; está en `.gitignore`) y reiniciá `npm run dev`:

```bash
eval "$(npx supabase status -o env)"
printf 'NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_ANON_KEY=%s\nRESEND_API_KEY=re_dummy\n' "$API_URL" "$ANON_KEY" > .env.local
```

Usuario de prueba y datos de ejemplo (fechas relativas a hoy). El login con
Google no está configurado en local: entrá con email y contraseña.

```bash
eval "$(npx supabase status -o env)"
curl -s -X POST "$API_URL/auth/v1/admin/users" -H "apikey: $SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SERVICE_ROLE_KEY" -H "Content-Type: application/json" \
  -d '{"email":"prueba@local.test","password":"prueba1234","email_confirm":true,"user_metadata":{"full_name":"Alumno Prueba"}}'
docker exec -i supabase_db_mi-estado-academico psql -U postgres < supabase/demo-local.sql
```

`db reset` borra el usuario: repetí los dos pasos.

Las tablas `usuario_materias`, `usuario_carreras` y `usuario_eventos` se
crearon a mano en producción antes de versionar el esquema;
`20260801000000_tablas_de_progreso_existentes.sql` las reconstruye desde el
código para la base local (ver el comentario de esa migración).

## Catálogo de planes

Desde diciembre de 2026 los planes viven en la base (tabla `planes`, un
documento JSON por plan) y se editan desde `/admin`. `supabase/catalogo/`
guarda la carga inicial: `instituciones.json` (universidades, facultades con
apodos y a qué facultad va cada plan) y `planes/<id>.json`. Para regenerar el
SQL de carga, que también es el seed local:

```bash
npx tsx scripts/sql-catalogo.ts
```

En producción, cada archivo de `supabase/catalogo/sql/` se pega en el SQL
Editor (primero `00-instituciones.sql`), una sola vez: hacen upsert, así que
volver a correrlos pisa lo editado desde `/admin`.

## Estado de esta migración (Fase 1 de la auditoría)

Las migraciones actuales son **puramente aditivas**: agregan el catálogo
relacional (`universidades`, `carreras`, `materias`, `correlatividades`,
`comisiones`, `comision_horarios`) y tablas de progreso nuevas
(`usuarios_perfil`, `materia_dificultad_votos`, `usuario_horarios_custom`).
**No tocan ni modifican** `usuario_materias`, `usuario_carreras` ni
`usuario_eventos`, que son las tablas que usa la app hoy en producción. El
cutover de esas tablas para que referencien `materias(id)` por FK real en
vez del string histórico (`materia_id`) queda para una migración posterior,
en conjunto con el refactor de la capa de aplicación que las consume.

## Aplicar esto al proyecto de Supabase real

Esto todavía **no se aplicó** al proyecto remoto — solo se probó contra el
stack local. Para llevarlo a producción:

```bash
npx supabase login                       # abre el navegador para autenticarse
npx supabase link --project-ref <ref>    # <ref> está en la URL del dashboard del proyecto
npx supabase db push                     # aplica las migraciones pendientes al remoto
```

`db push` es seguro de correr en cualquier momento porque las migraciones
actuales no alteran ni borran nada existente. Igual, antes de correrlo por
primera vez contra el proyecto real:

1. Sacar un backup desde el dashboard de Supabase (Database → Backups).
2. Correr `supabase db push` primero, verificar en el dashboard que las
   tablas nuevas aparecieron con los datos del catálogo.
3. Recién ahí seguir con la Fase 2 (que si va a tocar las tablas existentes).
