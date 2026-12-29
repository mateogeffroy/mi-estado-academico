# Instituciones, catálogo en la base y panel de administración: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sacar Roadmap, pasar los planes de estudio de archivos de código a Supabase, permitir buscar la facultad por nombre o apodo al registrarse, y sumar un panel `/admin` para cargar instituciones y planes.

**Architecture:**
- Cada plan es una fila en `planes` con `datos jsonb` que guarda la forma actual de `CareerData`, sin funciones.
- El Worker sirve dos cosas: un índice cacheado 60 s (`/api/catalogo`) y cada plan en una URL versionada por `updated_at` (`/api/planes/[id]?v=`), cacheada para siempre. Publicar cambia la versión, así que no hace falta invalidar nada.
- En el cliente, `getCareerData` sigue siendo síncrono y lee de un mapa en memoria. `PlanContext` carga ese mapa antes de calcular.
- El panel escribe directo con supabase-js. Los permisos los pone RLS; las validaciones, `validarPlan`, antes de guardar.

**Tech Stack:** Next.js 16 App Router, OpenNext sobre Cloudflare Workers, Supabase (Postgres + RLS + Auth) y Vitest. No se suman dependencias.

**Spec:** `docs/superpowers/specs/2026-12-29-instituciones-y-catalogo-design.md`

## Global Constraints

- Antes de escribir código de Next, leer la guía que corresponda en `node_modules/next/dist/docs/`, como pide `AGENTS.md`. Esta versión tiene cambios que rompen cosas.
- Migraciones:
  - Nunca `supabase db push`.
  - Cada migración se aplica en la base local: docker `supabase_db_mi-estado-academico`, puerto 54322.
  - En producción la corre el dueño, de a una, desde el SQL Editor.
- Identificadores que no cambian:
  - Los de plan (`utn-sistemas-2023`, …).
  - Los códigos de materia (`SIS-…`, `SI101`, …).
  - `usuario_carreras`, `usuario_materias` y `progreso_usuarios` no se tocan.
- Nunca usar otra carrera como plan de respaldo. Si un plan no carga, se muestra un error con la opción de reintentar.
- Las facultades y sus apodos iniciales son los de la sección "Modelo de datos" del spec.
- Textos de la interfaz:
  - En español rioplatense y en oración.
  - Con "No está tu facultad", el mensaje es: `¿No está tu facultad o tu carrera? Pedila en Instagram, en @miestadoacademico.com.ar.`
- Alcance: desktop. Mobile queda para después; solo se pide que no se rompa.
- Ningún mail ni dato personal del dueño va en el código, en migraciones ni en commits.
- Commits:
  - En prosa normal.
  - Terminan con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` y `Claude-Session: https://claude.ai/code/session_01Ux2rECLjmK2Mbv61DPKmdW`.
- Antes de cada commit corren `npx vitest run` y `npx tsc --noEmit`. El error de `ThemeProvider` / `next-themes/dist/types` ya existía y se ignora.

## Review Focus

1. **Plan despublicado.** Un usuario que ya tiene la carrera sigue viéndola completa. Solo desaparece del buscador. La regla RLS de lectura es `true` y el filtro `publicado` vive en el índice (Task 2 y Task 5).
2. **Falla la carga del plan** (red o 404). La app muestra error y botón de reintentar. Nunca muestra Sistemas ni guarda progreso contra otro plan (Task 6).
3. **Progreso de una materia que ya no existe.** Si el admin la borró del plan, las estadísticas y la grilla no fallan: la materia se ignora (Task 6).
4. **Búsqueda con variaciones.** Tildes, mayúsculas, espacios de más, apodos parciales ("regional") y palabras en otro orden ("unlp informatica") encuentran la facultad (Task 4).
5. **Admin de facultad fuera de lo suyo.** Si intenta escribir el plan de otra facultad, crear facultades o dar de alta administradores, la base lo rechaza (Task 2).

---

### Task 1: Retirar Roadmap y la barra "Terminás"

**Files:**
- Delete: `app/(app)/roadmap/`, `src/domain/services/roadmap.ts`, `src/domain/services/roadmap.test.ts`
- Modify:
  - `src/components/shell/navegacion.tsx`: icono, `ClaveSeccion` y la entrada `roadmap`.
  - `next.config.ts`: sacar `/roadmap` de `RUTAS_APP` y sumar el redirect `{ source: '/roadmap', destination: '/cuatrimestre', permanent: true }`.
  - `app/(landing)/presentacion/page.tsx`: el artículo del camino (`lp-camino`), que describe Roadmap, se reemplaza por uno de Plan con correlativas. El texto sale del spec: marcás lo que aprobaste y ves qué podés cursar.
  - `app/(app)/cuatrimestre/page.tsx`: sacar la barra "Terminás" (línea ~358) y el `useMemo` de `simularCarrera`.
  - `app/(app)/globals.css`: estilos de roadmap.
- Si después de esto `simularCarrera` y `optimizarCarrera` no tienen más usos (`grep -rn "simularCarrera\|optimizarCarrera" app src`), borrar `src/domain/services/simularCarrera.ts` y su test. Lo mismo para `titulos` si solo lo usaban esos.

**Interfaces:** Produces: nada.

- [ ] **Step 1:** Hacer las bajas y los cambios de arriba.
- [ ] **Step 2:** Correr `grep -rni "roadmap" app src next.config.ts`. Lo esperado: solo el redirect.
- [ ] **Step 3:** Correr `npx vitest run && npx tsc --noEmit`. Lo esperado: todo pasa.
- [ ] **Step 4:** Probar las rutas:
  - `curl -sI localhost:3000/roadmap` devuelve `308` a `/cuatrimestre`.
  - Cuatrimestre abre sin la barra.
- [ ] **Step 5:** Commit `feat: retirar Roadmap y la proyección "Terminás" de Cuatrimestre`.

### Task 2: Migración del catálogo

**Files:**
- Create: `supabase/migrations/20261229120000_catalogo_por_facultad.sql`
- Create: `supabase/pruebas/catalogo_permisos.sql`, una prueba en SQL que corre en una transacción con `rollback`.

**Interfaces:**
- Produces, tablas:
  - `universidades(id text pk, nombre text, sigla text)`
  - `facultades(id text pk, universidad_id text fk, nombre text, ciudad text, apodos text[] default '{}')`
  - `planes(id text pk, facultad_id text fk, nombre text, nombre_corto text, anio_plan int, datos jsonb not null, publicado bool default false, updated_at timestamptz default now(), updated_by uuid)`
  - `administradores(user_id uuid pk fk auth.users, facultad_id text fk null)`; `null` significa superadmin.
- Produces, funciones `security definer`:
  - `es_superadmin() returns bool`
  - `administra_facultad(f text) returns bool`: es superadmin o administra esa facultad.
  - `agregar_administrador(email text, facultad text) returns void`: solo superadmin. Busca en `auth.users` por email y falla si no existe.
- Produces, trigger: `updated_at = now()` y `updated_by = auth.uid()` en cada `update` de `planes`.

Al principio, y en este orden:
1. Borrar las tablas viejas sin uso de `20260809081332_catalogo.sql` (`comision_horarios, comisiones, correlatividades, materias, carreras, universidades`), con `drop table if exists … cascade`.
2. Antes del borrado, un bloque `do $$` que corta la migración con `raise exception` si alguna de esas tablas existe y tiene filas.
3. Borrar el tipo `tipo_correlatividad` con `drop type if exists`.

RLS:
- Lectura con `using (true)` en las cuatro tablas, salvo `administradores`. En esa, cada uno ve su propia fila y el superadmin ve todas.
- Escritura:
  - `planes`, con `administra_facultad(facultad_id)`.
  - `facultades` y `universidades`, solo con `es_superadmin()`.
  - `administradores`, sin escritura directa: solo por `agregar_administrador`.

- [ ] **Step 1: Escribir la prueba `supabase/pruebas/catalogo_permisos.sql`**
  - Prepara dos usuarios en `auth.users`: un superadmin y un admin de `unlp-informatica`.
  - Crea una facultad y un plan.
  - Con `set local role authenticated` y `set local request.jwt.claims` de cada uno, comprueba con `do $$ … raise exception` si falla:
    - anon lee un plan con `publicado = false`;
    - el admin de facultad no puede hacer `update` sobre un plan de `utn-frlp` (0 filas afectadas);
    - el admin de facultad no puede hacer `insert` en `facultades`;
    - el admin de facultad no puede llamar a `agregar_administrador`;
    - el superadmin sí puede hacer las tres cosas.
  - Termina con `rollback`.
- [ ] **Step 2: Correr la prueba y ver que falla.** Comando: `docker exec -i supabase_db_mi-estado-academico psql -U postgres -v ON_ERROR_STOP=1 < supabase/pruebas/catalogo_permisos.sql`. Lo esperado: error `relation "facultades" does not exist`.
- [ ] **Step 3: Escribir la migración.**
- [ ] **Step 4: Aplicarla en local.** Comando: `docker exec -i supabase_db_mi-estado-academico psql -U postgres -v ON_ERROR_STOP=1 < supabase/migrations/20261229120000_catalogo_por_facultad.sql`. Después, correr la prueba del Step 2. Lo esperado: termina sin error, con `ROLLBACK`.
- [ ] **Step 5:** Commit `feat: tablas de universidades, facultades, planes y administradores con RLS`.

### Task 3: Exportar los planes actuales a JSON y armar `CareerData` desde JSON

**Files:**
- Create:
  - `src/lib/catalogo/tipos.ts`
  - `src/lib/catalogo/armar.ts`
  - `src/lib/catalogo/armar.test.ts`
  - `scripts/exportar-catalogo.ts`
  - `scripts/sql-catalogo.ts`
  - `supabase/catalogo/instituciones.json` (a mano)
  - `supabase/catalogo/planes/<id>.json` (lo genera el script)
- Modify: `src/domain/entities/Materia.ts`, donde se suma `prefijoMaterias?: string` a `CareerInfo`.

**Interfaces:**
- Produces:
  - `type PlanDatos = { careerInfo: CareerInfo; SUBJECTS: Materia[]; ELECTIVAS: Record<number, Materia[]> }`
  - `type Indice = { universidades: {id; nombre; sigla}[]; facultades: {id; universidad_id; nombre; ciudad; apodos: string[]}[]; planes: {id; facultad_id; nombre; nombre_corto; anio_plan; version: string}[] }`, solo planes publicados. Va en `tipos.ts`.
  - `armarCareerData(datos: PlanDatos): CareerData`, con `ALL = [...SUBJECTS, ...Object.values(ELECTIVAS).flat()]` y `getSubjectById` armado sobre `ALL`.
  - Archivo de instituciones:
    - `instituciones.json` tiene las universidades, las facultades con sus apodos y `planes: {id, facultad_id, nombre, nombre_corto, anio_plan}[]`.
    - `nombre` sale de `CARRERAS_POR_UNI`, sin " (Plan N)".
    - `nombre_corto` sale de `NOMBRES_CARRERAS`.
    - Las facultades se asignan así:
      - `utn-*` → `utn-frlp`;
      - `unlp-apu|sistemas|informatica` → `unlp-informatica`;
      - `unlp-psicologia-2012` → `unlp-psicologia`;
      - `unlp-computacion-2024` → `unlp-ingenieria`;
      - `unlp-sonido-2023` → `unlp-artes`.
  - `prefijoMaterias` se copia de `CAREER_MATERIA_PREFIX` dentro de cada `careerInfo`, salvo cuando es `null`.
  - `scripts/sql-catalogo.ts` escribe `supabase/catalogo/sql/00-instituciones.sql` y un `NN-<id>.sql` por plan, con `insert … on conflict (id) do update` y `publicado = true`. Van separados para que entren en el SQL Editor.

- [ ] **Step 1: Escribir el test `armar.test.ts`.** Para cada id de `careersRegistry`, lee `supabase/catalogo/planes/<id>.json`, lo pasa por `armarCareerData` y compara con el registro:
  - `expect(armado.ALL.map(m => m.id).sort()).toEqual(registro.ALL.map(m => m.id).sort())`
  - `expect(armado.SUBJECTS).toEqual(registro.SUBJECTS)`
  - `expect(armado.careerInfo).toMatchObject(registro.careerInfo)`
  - `expect(armado.getSubjectById(registro.ALL[0].id)).toEqual(registro.ALL[0])`
- [ ] **Step 2: Correr el test y ver que falla.** Comando: `npx vitest run src/lib/catalogo/armar.test.ts`. Lo esperado: FAIL, porque no existe el módulo o el JSON.
- [ ] **Step 3: Escribir `armar.ts`, `tipos.ts` y `exportar-catalogo.ts`.** El exportador hace `JSON.stringify(datos, null, 1)` del registro y le suma `prefijoMaterias`. Después, correr `npx tsx scripts/exportar-catalogo.ts`.
- [ ] **Step 4: Correr el test y ver que pasa.** Si `ALL` no coincide en algún plan (por ejemplo, `quimica-2008` toma solo `ELECTIVAS[3]` y `[5]`), sumar `ALL_EXTRA` o corregir el JSON de ese plan. La regla de `armarCareerData` no se cambia, y lo que se haga se documenta en el commit.
- [ ] **Step 5: Generar el SQL y cargarlo en local.** Comandos: `npx tsx scripts/sql-catalogo.ts` y `for f in supabase/catalogo/sql/*.sql; do docker exec -i supabase_db_mi-estado-academico psql -U postgres -v ON_ERROR_STOP=1 < "$f"; done`. Lo esperado: `select count(*) from planes` devuelve 15.
- [ ] **Step 6:** Commit `feat: planes actuales exportados a JSON y SQL de carga del catálogo`.

### Task 4: Validar planes y buscar facultades

**Files:**
- Create: `src/lib/catalogo/validarPlan.ts` y su `.test.ts`
- Create: `src/lib/catalogo/buscarFacultades.ts` y su `.test.ts`

**Interfaces:**
- Produces: `validarPlan(datos: unknown): string[]`. Devuelve la lista de errores en español; vacía significa que el plan es válido.
- Produces: `buscarFacultades(texto: string, indice: Indice): Indice['facultades']`. Normaliza con `normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()`. Cada palabra del texto tiene que aparecer en el nombre, la ciudad, los apodos o el nombre y la sigla de la universidad. Con texto vacío devuelve todas.

- [ ] **Step 1: Escribir los tests.**
  - `validarPlan`, uno por regla, con el mensaje que contiene:
    - un id repetido: `'SIS-01' repetida`;
    - una correlativa que no existe en el plan: `'SIS-02' pide 'XX-9', que no está en el plan`;
    - un ciclo de correlativas: `ciclo`;
    - un horario con `inicio >= fin`, o fuera de `HH:MM`: `horario`;
    - `careerInfo.nombre` vacío o `nivel` que no es número: `nombre` / `nivel`.
  - `validarPlan`, sobre datos reales: para cada `supabase/catalogo/planes/*.json`, `expect(validarPlan(json)).toEqual([])`.
  - `buscarFacultades`, con el índice de `instituciones.json`:
    - `'utn la plata'`, `'FRLP'`, `'  regional  '` y `'Facultad Regional La Plata'` dan `['utn-frlp']`;
    - `'informática unlp'` y `'unlp informatica'` incluyen `unlp-informatica`;
    - `'bellas artes'` da `['unlp-artes']`;
    - `'xyz'` da `[]`;
    - `''` devuelve las 5.
- [ ] **Step 2: Correr los tests y ver que fallan.** Comando: `npx vitest run src/lib/catalogo`.
- [ ] **Step 3: Escribir el código.** Ciclos: DFS sobre `correlCursada ∪ correlAprobada`.
- [ ] **Step 4: Correr los tests.** Si un plan real falla la validación, corregir el dato, no la regla, y anotarlo en el commit.
- [ ] **Step 5:** Commit `feat: validación de planes y buscador de facultades por nombre y apodo`.

### Task 5: Endpoints del catálogo en el Worker

**Files:**
- Create: `app/api/catalogo/route.ts` y `app/api/planes/[id]/route.ts`
- Create: `src/lib/catalogo/servidor.ts`

**Interfaces:**
- Produces: `obtenerIndice(): Promise<Indice>`, que lee con el cliente anon. `planes` se filtra por `publicado = true`, y `version` es `updated_at` en ISO.
- Produces: `obtenerPlan(id: string): Promise<PlanDatos | null>`. No filtra por `publicado`.
- Produces: `GET /api/catalogo` devuelve `Indice` con `Cache-Control: public, max-age=60`.
- Produces: `GET /api/planes/<id>?v=<version>` devuelve `PlanDatos`, o 404. Si trae `v`, va con `Cache-Control: public, max-age=31536000, immutable`; si no, con `max-age=60`.
- Caché en el Worker:
  - Usar `caches.default` cuando existe (en Workers). La clave es la URL completa.
  - En `next dev` no existe, así que se lee directo.
  - Leer antes `node_modules/next/dist/docs/` sobre Route Handlers y la documentación de OpenNext sobre `getCloudflareContext` y la Cache API.

- [ ] **Step 1:** Escribir los dos handlers y `servidor.ts`.
- [ ] **Step 2: Probar contra la base local.** Comandos: `curl -s localhost:3000/api/catalogo | jq '.facultades|length'`, que tiene que dar `5`, y `curl -sI "localhost:3000/api/planes/utn-sistemas-2023?v=x"`, que tiene que dar `200` con `immutable`. Además, `curl -s -o /dev/null -w '%{http_code}' localhost:3000/api/planes/no-existe` tiene que dar `404`.
- [ ] **Step 3: Probar con un plan despublicado.** Con `update planes set publicado=false where id='unlp-apu-2021'` en local, `unlp-apu-2021` no aparece en `/api/catalogo` pero `/api/planes/unlp-apu-2021` sigue respondiendo `200`. Volver a publicarlo después.
- [ ] **Step 4:** Commit `feat: índice del catálogo y planes versionados servidos con caché desde el Worker`.

### Task 6: La app lee el catálogo de la base

**Files:**
- Create: `src/lib/catalogo/cliente.ts` y su `.test.ts`
- Modify:
  - `src/context/PlanContext.tsx`
  - `src/application/useCases/gestionarCarreras.ts`
  - `src/application/useCases/cargarEstadoAcademico.ts`, si recibe `obtenerCareerData`
  - `app/(app)/page.tsx`, `app/(app)/plan/page.tsx` y `app/(app)/perfil/page.tsx`, donde `NOMBRES_CARRERAS` y `nombreCarrera` pasan a `nombreCorto` y `nombreLargo`
  - `src/domain/services/regresion.test.ts`, que pasa a leer el JSON de `supabase/catalogo/planes/` con `armarCareerData`
  - `scripts/generar-seed-catalogo.ts`: borrarlo, porque lo reemplaza la Task 3
- Delete:
  - `src/lib/data/utn/`, `src/lib/data/unlp/`, `src/lib/data/registry.ts`, `src/lib/data/registry.test.ts` y `src/lib/data/carreras.ts`
  - Antes, pasar a JSON lo que solo usaban ellos, y no borrar `calendario.ts`.
  - El test de la Task 3 que compara contra el registro se borra junto con el registro. Lo que lo reemplaza es el test de datos reales de `validarPlan`.

**Interfaces:**
- Consumes: `Indice`, `PlanDatos` y `armarCareerData` (Task 3), y los endpoints (Task 5).
- Produces:
  - `cargarIndice(): Promise<Indice>`, memoizado.
  - `cargarPlanes(ids: string[]): Promise<void>`. Pide `/api/planes/<id>?v=<version del índice>` y guarda el resultado en un `Map` del módulo.
  - `getCareerData(id: string): CareerData | null`, síncrono.
  - `nombreCorto(id): string` y `nombreLargo(id): string`. Salen del índice y del plan cargado; si falta, devuelven `'Carrera sin definir'`.
  - `prefijoDe(id): string | null`, que lee `careerInfo.prefijoMaterias`.
- `PlanContext`:
  - Antes de `cargarEstadoAcademico`, hace `await cargarPlanes(todasLasCarreras)`.
  - Expone `careerData: CareerData | null`. Las pantallas ya esperan `loading`.
  - Si falla, hace `setError('No se pudo cargar tu plan de estudios.')` y pone un botón "Reintentar" que vuelve a cargar.
  - Nunca usa `utn-sistemas-2023` como respaldo.

- [ ] **Step 1: Escribir los tests de `cliente.test.ts`.** Con `fetch` mockeado:
  - `cargarPlanes(['a'])` y después `getCareerData('a')` devuelve el plan armado. `fetch` se llamó con `/api/planes/a?v=<version>`.
  - `getCareerData('no-cargado')` devuelve `null`.
  - Si `fetch` responde 500, `cargarPlanes` rechaza.
  - En `calcularEstadisticas.test.ts`, un caso con progreso de una materia que no está en el plan: no lanza error y la ignora en los totales.
- [ ] **Step 2:** Correr los tests y ver que fallan.
- [ ] **Step 3:** Escribir `cliente.ts` y migrar los consumidores. Correr `grep -rn "lib/data/registry\|lib/data/carreras\|CARRERAS_POR_UNI\|NOMBRES_CARRERAS" app src scripts`. Lo esperado: sin resultados.
- [ ] **Step 4:** Correr `npx vitest run && npx tsc --noEmit`. Lo esperado: todo pasa.
- [ ] **Step 5: Probar en la app.** Con el usuario de prueba local, Plan, Cuatrimestre, Horario e Inicio muestran lo mismo que antes, y no hay errores en la consola. Usar el script de Playwright `rm.cjs` del scratchpad, adaptado a `/plan`.
- [ ] **Step 6: Probar una falla de red.** En la app, cortar `/api/planes` (por ejemplo, desde las herramientas de red del navegador) tiene que mostrar el error y el botón "Reintentar", no Sistemas.
- [ ] **Step 7:** Commit `feat: la app lee los planes del catálogo en la base`.

### Task 7: Buscador de carrera en registro, perfil, login y landing

**Files:**
- Create: `src/components/BuscadorCarrera.tsx`
- Modify:
  - `app/(app)/onboarding/page.tsx`
  - `app/(app)/perfil/page.tsx`, la parte de los dos `Select` de "agregar carrera"
  - `app/(app)/login/page.tsx`, la lista de universidades de la línea ~144
  - `app/(landing)/presentacion/page.tsx`, la lista "Planes que ya están cargados"

**Interfaces:**
- Consumes: `cargarIndice` y `buscarFacultades`.
- Produces: `<BuscadorCarrera onElegir={(planId: string) => void} deshabilitados?: string[] />`.
- Login y landing leen el índice del lado del servidor con `obtenerIndice()` (Task 5).

Comportamiento del buscador:
- Un campo de texto con placeholder `Buscá tu facultad: UTN La Plata, Informática UNLP…`.
- Debajo, las facultades que coinciden, cada una con su nombre y su universidad.
- Al elegir una facultad, aparecen sus carreras con su plan y un "Cambiar facultad".
- Las carreras deshabilitadas muestran "(ya inscripto)".
- Si no hay resultados, muestra el texto fijado en Global Constraints.
- Se puede usar con teclado: flechas para moverse, Enter para elegir y foco visible.

- [ ] **Step 1:** Escribir el componente y reemplazar los `Select` de onboarding y perfil.
- [ ] **Step 2:** Probar con Playwright en local:
  - en onboarding, escribir "frlp", elegir UTN FRLP, elegir Ingeniería en Sistemas y confirmar lleva a `/plan` con esa carrera;
  - "xyz" muestra el texto de Instagram.
- [ ] **Step 3:** Probar login y landing: `curl` a `/presentacion` y `/login` devuelve 200, y la lista sale del índice. Despublicar un plan en local lo saca de las dos dentro de los 60 s que dura la caché.
- [ ] **Step 4:** Correr `npx vitest run && npx tsc --noEmit`, y hacer commit `feat: buscador de facultad y carrera en el registro y el perfil`.

### Task 8: Panel `/admin`

**Files:**
- Create:
  - `app/(app)/admin/page.tsx`, con los planes a los que tiene acceso y, si es superadmin, también facultades y administradores
  - `app/(app)/admin/facultades/page.tsx`, solo superadmin: alta y edición de universidades y facultades con sus apodos (chips)
  - `app/(app)/admin/planes/[id]/page.tsx`, el editor
  - `app/(app)/admin/admin.css`, si hace falta
- Modify:
  - `next.config.ts`: sumar `/admin` y `/admin/:path*` a `RUTAS_APP`.
  - `app/(app)/perfil/page.tsx`: un enlace "Administración" visible solo si existe la fila en `administradores`.

**Interfaces:**
- Consumes:
  - `validarPlan`, `armarCareerData` y `PlanDatos`;
  - el cliente `supabase` de `src/lib/supabase.ts`;
  - la RPC `agregar_administrador(email, facultad)`.
- Para saber el rol, se lee `select facultad_id from administradores where user_id = auth.uid()`:
  - sin fila, redirige a `/`;
  - con `facultad_id` en `null`, es superadmin.

El editor de plan tiene:
- **Datos del plan:** nombre, nombre corto, año, títulos, créditos, `sinCorrelativasPorHoras` y `prefijoMaterias`.
- **Tabla de materias:**
  - Columnas: código, número, nombre, nivel, horas, duración, electiva (nivel de `ELECTIVAS`) y horas anuales.
  - Las correlativas para cursar y para rendir se eligen entre las materias del mismo plan.
- **Comisiones** de cada materia, que se abren desde la fila: código, duración y días con inicio y fin.
- **Importar JSON:** un textarea que reemplaza el borrador. Es para la carga en conjunto a partir de un PDF.
- **Vista previa:** la grilla por nivel, con el mismo componente que usa la página Plan si se puede reutilizar sin el contexto; si no, una lista por nivel.
- **Guardar:**
  - Corre `validarPlan` y muestra los errores sin guardar.
  - Si no hay errores, hace `update` o `insert` de `planes` con un toggle "Publicado".
  - Si el plan existe y se borran materias, avisa antes de guardar: `Sacaste N materias. Quien las tenga marcadas las va a dejar de ver.`
  - Plan nuevo: el id se arma como `<facultad>-<slug>-<año>`, se puede editar antes del primer guardado y después queda fijo.

- [ ] **Step 1: Dar el rol de superadmin en local.** Al usuario de prueba, por SQL: `insert into administradores (user_id) select id from auth.users where email='capturas-local@example.com'`.
- [ ] **Step 2:** Escribir las tres páginas.
- [ ] **Step 3: Probar con Playwright en local.**
  - Como superadmin:
    - crear la facultad "Prueba" con el apodo "PRB";
    - importar el JSON de `unlp-apu-2021` con otro id;
    - meter una correlativa inexistente y ver el error;
    - corregirla, publicar, y que aparezca en el buscador al escribir "prb".
  - Dar de alta como admin de `unlp-informatica` a un segundo usuario local, `prueba-admin@example.com` (crearlo con `supabase auth` local o por SQL). Ese usuario no ve "Facultades" y solo ve los planes de Informática.
- [ ] **Step 4:** Correr `npx vitest run && npx tsc --noEmit && npx eslint app src`, y hacer commit `feat: panel de administración de instituciones y planes`.

### Task 9: Cuatrimestre, tocar la materia la suma como cursando

**Files:**
- Modify: `app/(app)/cuatrimestre/page.tsx` y el modal de materia que usa esa página (ubicarlo con `grep -n "Marcar como" app src`)

**Interfaces:** Consumes: `cambiarEstadoMateria(id, accion)` de `PlanContext`.

Qué cambia:
- Tocar una tarjeta disponible la suma al borrador como cursando y abre el modal.
- El modal muestra las comisiones para elegir o cambiar, las correlativas y "Qué destraba" (aprobándola y cursándola).
- En Cuatrimestre no aparecen los botones "Marcar como"; siguen en Plan.
- "Quitar del cuatrimestre" se mantiene.
- En una materia ya cursada, el botón de recursar queda como está (decisión de Claude, mientras el dueño no defina otra cosa).

- [ ] **Step 1:** Averiguar por qué "Qué destraba" sale en localhost y no en develop:
  - abrir la misma materia en las dos;
  - si depende de los datos, la sección se muestra siempre, con `No destraba otras materias.` cuando está vacía;
  - anotar la causa en el commit.
- [ ] **Step 2:** Implementar el cambio y probarlo con Playwright:
  - tocar una materia disponible la deja cursando en el borrador y abre el modal;
  - el modal no tiene "Marcar como" y tiene "Qué destraba".
- [ ] **Step 3:** Correr `npx vitest run && npx tsc --noEmit`, y hacer commit `feat: en Cuatrimestre tocar una materia la suma como cursando y abre sus comisiones`.

### Task 10: Integración y salida

- [ ] **Step 1: Lo que hace el dueño en producción ANTES de mergear a `develop`** (el Worker de develop usa la base de producción; el código de `main` no lee estas tablas, así que no hay ventana sin planes). En el SQL Editor, en este orden:
  1. Revisar que las tablas viejas del catálogo estén vacías o no existan: `select to_regclass('public.materias'), to_regclass('public.universidades');` y, si existen, `select count(*)` de cada una.
  2. Correr `20261229120000_catalogo_por_facultad.sql`.
  3. Correr cada archivo de `supabase/catalogo/sql/`, empezando por `00-instituciones.sql`. Una sola vez: volver a correrlos pisa lo editado desde `/admin`.
  4. Revisar que no haya carreras de usuarios sin plan: `select carrera_id, count(*) from usuario_carreras where carrera_id not in (select id from planes) group by 1;`. Lo esperado: sin filas. Si aparece alguna, avisar antes de seguir.
  5. Darse el rol de superadmin: `insert into administradores (user_id) select id from auth.users where email = '<tu email>';`.
- [ ] **Step 2:** Push de `feat/instituciones` y PR a `develop`, con el permiso del dueño.
- [ ] **Step 3: Probar en develop.**
  - app-develop: registro con el buscador, plan de un usuario existente intacto y `/admin` abre.
  - develop: la landing muestra los planes desde la base.
- [ ] **Step 4: El blog.** El PR #20 (blog) va a `develop` cuando el dueño lo apruebe.
- [ ] **Step 5: Salida a producción.** Con el visto bueno del dueño, PR de `develop` a `main`. Antes, el dueño corre `20261212120000_borrar_eventos_pasados.sql` en producción, contando las filas primero. Avisar que los usuarios van a tener que volver a iniciar sesión en app.\*.
