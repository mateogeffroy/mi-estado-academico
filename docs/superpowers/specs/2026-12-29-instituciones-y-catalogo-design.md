# Próxima versión: instituciones, catálogo en la base y panel de administración

Fecha: 29/12/2026. Estado: aprobado por el dueño el 29/12/2026.

## Por qué

Los reels de Instagram traen gente nueva que no se puede registrar porque su
carrera no está cargada. Hoy sumar una carrera es escribir un archivo de código
y desplegar. La próxima versión tiene que permitir sumar instituciones y planes
sin tocar código, que cada estudiante encuentre su facultad por el nombre que
usa en la calle, y dejar la puerta abierta a que una facultad cargue lo suyo.

Todo sale en una sola versión (decisión del dueño: no sirve partirlo).

## Qué entra

1. **Sin Roadmap.** Se retira porque no cumplió la expectativa.
2. **Catálogo en la base.** Universidades, facultades y planes pasan a Supabase.
   Los archivos de `src/lib/data/{utn,unlp}/` dejan de ser la fuente.
3. **Buscador de instituciones** en el registro (onboarding), en el perfil y en
   la landing: se busca la facultad por nombre, sigla o apodo.
4. **Panel `/admin`** en app.\*: el dueño (superadmin) carga universidades,
   facultades con sus apodos y planes; da de alta a mano administradores de
   facultad, que solo editan lo suyo.
5. **Carga de planes nuevos** (los pedidos por Instagram): el dueño adjunta el
   plan y se arma en conjunto; se cargan desde el panel.
6. Lo que ya estaba en `develop` y no salió a producción: landing, blog (PR #20),
   ajustes de Plan y Cuatrimestre, columna `recursando`.

## Qué no entra

- Registro o solicitud de cuenta por parte de las facultades (las cuentas las
  da de alta el dueño).
- Mapa o búsqueda por ubicación como en la app móvil.
- Versión mobile (sigue la regla: desktop primero, mobile después).
- Cambio de backend (ver "Costos").

## Lo que no debe pasar (anti-objetivos)

- Que un usuario existente pierda su progreso o tenga que volver a elegir carrera.
- Que un error de carga en el panel rompa el plan que ya usa la gente.
- Que cada visita lea el catálogo de la base: con tráfico nuevo eso se come el
  cupo gratis de Supabase.

## ¿Los planes siguen en código o se guardan en la base?

**Se guardan en la base.** El código deja de tener planes.

Por qué no seguir en código: para sumar una carrera hace falta programar y
desplegar, y una facultad nunca podría cargar lo suyo. Es justo lo que frena hoy
a la gente que llega por los reels.

### Cómo se guardan: un documento por plan

Se consideraron dos formas:

| | Un documento JSON por plan (elegida) | Tablas por materia, correlativa y comisión |
|---|---|---|
| Cambios en la app | Mínimos: el plan sigue llegando con la misma forma que hoy (`CareerData`), así que Plan, Cuatrimestre, Horario y los cálculos no cambian | Grandes: hay que rearmar el plan desde varias tablas en cada pantalla |
| Integridad | Se valida al guardar desde el panel (correlativas que existan, sin ciclos, horarios válidos) | La garantiza la base con claves foráneas |
| Edición | Se edita y publica el plan entero, con vista previa | Se edita fila por fila; un plan a medio cargar queda visible |
| Caché | Un plan = una lectura, fácil de cachear | Varias consultas por plan |

Se elige el documento porque un plan se lee entero, se edita entero y cambia
pocas veces por año; y porque deja la lógica de la app intacta. Las tablas
`universidades`, `carreras`, `materias`, `correlatividades`, `comisiones` y
`comision_horarios` de la migración `20260809081332_catalogo.sql` no las usa la
app; esta versión las reemplaza (ver "Pendiente de verificar").

### Compatibilidad con el progreso guardado

- El plan conserva su identificador actual (`utn-sistemas-2023`, etc.), que es el
  que guardan `usuario_carreras` y `progreso_usuarios`.
- Las materias conservan sus códigos actuales (`SIS-…`, `SI101`…), que son los de
  `usuario_materias.materia_id`.
- Por eso no hay que migrar datos de usuarios: solo cargar los planes actuales
  en la tabla nueva con un script que lee los archivos de hoy (se adapta
  `scripts/generar-seed-catalogo.ts`).
- Regla para planes nuevos: códigos de materia únicos dentro del plan y con un
  prefijo propio del plan, para que el borrado al desanotarse no toque otras
  carreras (hoy UNLP comparte códigos entre carreras y por eso no se borra por
  prefijo; ver `CAREER_MATERIA_PREFIX`).

## Modelo de datos

```
universidades  id (slug: 'utn', 'unlp'), nombre, sigla
facultades     id (slug: 'utn-frlp'), universidad_id, nombre, ciudad,
               apodos text[]   -- 'UTN FRLP', 'UTN La Plata', 'Regional La Plata'…
planes         id (slug actual: 'utn-sistemas-2023'), facultad_id, nombre,
               anio_plan, datos jsonb, publicado bool, updated_at, updated_by
administradores user_id, facultad_id (null = superadmin)
```

- `datos` tiene la forma de `CareerData` sin funciones: `careerInfo`, materias
  con correlativas y comisiones, electivas, y los flags especiales que hoy hay
  (`sinCorrelativasPorHoras` de UTN-FRLP, `onlyIngenieria`, seminario, etc.).
  `getSubjectById` se arma al leer.
- Permisos (RLS): todos leen lo publicado; escribe el superadmin, o el
  administrador de esa facultad sobre sus planes. Solo el superadmin crea
  universidades, facultades y administradores.
- Las facultades actuales (confirmadas por el dueño): UTN Facultad Regional La
  Plata; UNLP Informática, Psicología, Ingeniería y Artes (la Tecnicatura en
  Sonido). Apodos iniciales (propuesta de Claude, se corrigen desde el panel):
  - UTN FRLP: "UTN La Plata", "FRLP", "Facultad Regional La Plata", "Regional La Plata".
  - UNLP Informática: "Facultad de Informática", "Info UNLP".
  - UNLP Psicología: "Facultad de Psicología", "Psico UNLP".
  - UNLP Ingeniería: "Facultad de Ingeniería", "Ingeniería UNLP".
  - UNLP Artes: "Facultad de Artes", "Bellas Artes", "FBA".

## Buscador de instituciones

- Se escribe "utn la plata", "frlp", "informatica unlp"… y aparecen facultades.
  Se compara sin tildes ni mayúsculas contra nombre, sigla de la universidad,
  ciudad y apodos.
- Al elegir la facultad se listan sus carreras con su plan.
- Las facultades son pocas (decenas), así que se descargan una vez y se filtran
  en el navegador: sin búsqueda en la base, sin extensiones de Postgres. Si algún
  día son miles, se pasa a búsqueda en la base.
- Si no aparece la facultad o la carrera: mensaje que invita a pedirla por
  Instagram, igual que el comentario fijado de los reels.
- Los apodos de cada facultad los consulta el dueño con quien la pide y los
  carga en el panel.

## Panel `/admin`

- Ruta dentro de app.\*; solo entra quien figure en `administradores`.
- Superadmin: universidades, facultades (con apodos), planes de cualquier
  facultad, y alta de administradores por email de una cuenta ya registrada.
- Administrador de facultad: solo los planes de su facultad.
- Editor de plan:
  - Datos del plan (nombre, año, títulos, créditos, reglas especiales).
  - Materias: código, nombre, nivel, horas, duración, correlativas para cursar y
    para rendir (elegidas de las materias del mismo plan), electiva o no.
  - Comisiones por materia con días y horarios.
  - **Importar JSON**: para la carga en conjunto (el dueño adjunta el PDF, se
    arma el JSON, el dueño lo pega, lo revisa en pantalla y publica).
  - Vista previa con la grilla del Plan antes de publicar.
  - Validación al guardar; un plan con errores no se publica.
- Despublicar un plan lo oculta del buscador, pero quien ya lo tiene lo sigue
  viendo (no se rompe a nadie).

## Lectura del catálogo y caché

Requisito: abrir la app no puede costar una lectura de Supabase por visita.

- La lista de facultades y planes, y cada plan, se sirven desde el Worker con
  caché y se invalidan al publicar desde el panel.
- El navegador guarda el plan con su `updated_at` y solo lo vuelve a pedir si
  cambió.
- Hoy OpenNext está sin caché incremental (`open-next.config.ts`); el
  constructor elige el mecanismo (caché incremental de OpenNext en KV/R2, o la
  Cache API del Worker), leyendo antes `node_modules/next/dist/docs/` como pide
  `AGENTS.md`.

## Retiro de Roadmap

- Se borran `app/(app)/roadmap/`, `src/domain/services/roadmap.ts` y su test,
  `optimizarCarrera` (solo lo usa Roadmap), la entrada del menú
  (`src/components/shell/navegacion.tsx`), `/roadmap` de `RUTAS_APP` en
  `next.config.ts` y el bloque "Para cada cuatrimestre" de la landing que lo
  describe (`app/(landing)/presentacion/page.tsx`).
- `/roadmap` redirige a `/cuatrimestre` por si alguien tiene el enlace.
- Se saca también la barra "Terminás: …" de Cuatrimestre (decisión del dueño):
  es una proyección del estilo Roadmap y se leía raro con 0 materias ("1C 2036").
  Si después de eso `simularCarrera` no tiene más usos, se borra con su test.

## Cambios de Cuatrimestre ya pedidos

- Tocar una materia la suma como cursando y abre el modal con sus comisiones,
  correlativas y "Qué destraba". Sin botones "Marcar como" (quedan en Plan).
- Verificar por qué "Qué destraba" aparece en localhost y no en develop
  (sospecha: depende de los datos de cada base).
- Pendiente de definir: recursar una materia ya cursada.

## Costos y métricas

### Lo que se midió (29/12/2026, base de producción)

| Medida | Hoy | Límite gratis | Uso |
|---|---|---|---|
| Tamaño de la base | 30 MB | 500 MB | 6 % |
| Filas de progreso (`usuario_materias`) | ~18.800 | — | — |
| Carreras elegidas (`usuario_carreras`) | ~460 | — | del orden de 400 usuarios |
| Respaldo viejo (`respaldo.*`) | ~3,3 MB | — | se puede borrar |

El catálogo en la base suma poco: un plan ronda 50–100 KB, así que veinte
planes son unos 2 MB.

### Lo que se midió en los paneles (30 días al 29/12/2026)

| Medida | Hoy | Límite gratis | Uso |
|---|---|---|---|
| Pedidos al dominio (Cloudflare, total del mes) | 121.660 | — | — |
| Pico de pedidos en un día | ~12.000 (27/12) | 100.000 por día | 12 % |
| Visitantes únicos del mes | 2.500 | — | — |
| Pedidos servidos desde caché | 26 % | — | — |
| Egreso de Supabase por día (pico) | ~3 MB (26/12) | 5 GB por mes | menos del 2 % del mes |
| Usuarios activos (MAU, período que arrancó el 21/12) | 93 al 28/12 | 50.000 | 0,2 % |

- El conteo de Cloudflare es del dominio entero, así que incluye archivos
  estáticos, que no cuentan para el límite del Worker: los pedidos reales del
  Worker son menos todavía.
- El egreso de Supabase es mitad login y mitad consultas de datos.
- Los usuarios activos saltaron de ~10 a 93 entre el 25 y el 28/12, cuando
  arrancaron los reels: es el número a mirar si la difusión crece.
- Margen: el pico diario tendría que multiplicarse por ~6 para llegar al umbral
  de Workers Paid, el egreso por más de 50 y los usuarios activos por más de 400
para acercarse a los de Supabase.

### Cuándo pasar a pago

- **Cloudflare Workers Paid (5 USD/mes):** cuando el pico diario pase de
  ~70.000 pedidos. Ojo: el plan gratis no pasa solo al pago; al llegar a 100.000
  la app deja de responder hasta las 21:00 de Argentina (medianoche UTC). Ya en
  el plan pago, lo que exceda se cobra solo (unos 0,30 USD por millón).
- **Supabase Pro (25 USD/mes):** cuando el MAU pase de ~40.000, el egreso de
  ~4 GB/mes o la base de ~400 MB. Pro incluye 100.000 MAU y 250 GB de egreso;
  con el tope de gasto desactivado, el exceso se cobra solo.
- Con la caché del catálogo, el egreso de Supabase queda casi solo en el
  progreso de cada usuario, que es chico.

### ¿Backend propio por transacción (Lambda) en vez de Supabase Pro?

No en esta versión. Lo que cuesta en Supabase no es correr funciones (eso ya lo
hacen gratis los Workers) sino la base Postgres administrada con backups, el
login con Google y los permisos por usuario. Con Lambda igual hay que pagar una
base y un login aparte. La opción barata real sería D1 (la base de Cloudflare,
incluida en los 5 USD de Workers Paid) con un login propio, a costa de reescribir
la capa de datos y el login, y de perder RLS. Se reevalúa con números reales si
el uso se acerca a los límites gratis de Supabase.

## Pendiente de verificar

- Si las tablas de catálogo de `20260809081332_catalogo.sql` existen en la base
  de producción (las migraciones se corren a mano y el historial remoto está
  vacío). Si existen y están vacías, la migración nueva las borra; si no, no se
  crean.

## Despliegue

- Rama `feat/instituciones` desde `develop`; PR a `develop`.
- Migración nueva: se corre en local y el dueño la corre en producción desde el
  SQL Editor. Después, el script de carga de los planes actuales (genera SQL
  para pegar en el SQL Editor).
- Antes de `develop → main` sigue pendiente `20261212120000_borrar_eventos_pasados.sql`
  (contar filas antes).
- Los usuarios tendrán que volver a iniciar sesión en app.\*.

## Lo que queda al criterio del constructor

- Mecanismo de caché en OpenNext.
- Diseño visual del panel (sobrio, alineado con la app).
- Formato exacto del JSON de importación (el de `CareerData`).
- Cómo se valida el JSON (con o sin una librería de esquemas).
