# Rediseño "Copiloto de la cursada" — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir Mi Estado Académico en una webapp de uso diario: shell con sidebar, inicio "Hoy primero" con cuenta regresiva de exámenes, secciones Horario/Exámenes/Cuatrimestre nuevas, materia en panel lateral, buscador Ctrl+K y Pro simulado, con el look Libreta (claro) / Nocturno (oscuro).

**Architecture:** La lógica nueva (agenda del día, cuenta regresiva, nota necesaria, superposición, proyección, búsqueda) va como funciones puras en `src/domain/services/` con tests vitest. La UI consume esas funciones vía `usePlan()`. El panel de materia usa rutas interceptadas de Next (`@panel/(.)materia/[id]`) para no perder la vista de fondo y mantener `/materia/[id]` como link directo. Las transiciones usan framer-motion en `app/template.tsx`.

**Tech Stack:** Next 16 app router, React 19, Tailwind 4 + CSS variables en `app/globals.css`, framer-motion (ya instalado), next-themes, Supabase, vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-redisenio-copiloto-design.md`

## Global Constraints

- Branch `feat/redisenio-claude2` (base `develop`). No pushear sin pedido del dueño.
- Cero controles nativos: ningún `<select>`, `<input type="date|time|number">`, `alert()`, `confirm()`, `prompt()` ni atributo `title=` en `app/` o `src/`.
- Sin dependencias nuevas.
- Claro "Libreta": bg `#f6f3ee`, sidebar `#efeae2`, card `#fbf9f5`, borde `#e4ddd2`, tinta `#1f2a44`, texto `#3d3a35`, secundario `#7a7368`, etiqueta `#a39a8c`, urgente `#c2410c`. Estados: aprobada `#4d7c5a`, cursada `#d6a33a`, cursando `#1f2a44`, pendiente `#e4ddd2`.
- Oscuro "Nocturno": bg `#0e1116`, sidebar `#12161d`, card `#151a22`, borde `#1f2530`, texto `#a8b0bd`, fuerte `#f1f4f8`, secundario `#6b7484`, etiqueta `#566072`, acento `#60a5fa`, urgente `#fb923c`. Estados: aprobada `#22c55e`, cursada `#fbbf24`, cursando `#3b82f6`, pendiente `#262d3a`.
- Tipografía: Instrument Sans (UI, títulos peso 600) + IBM Plex Mono (todo número: horas, días, notas, contadores). Logo en Syne 800, sin cambios.
- Animaciones cortas (≤ 250 ms) y desactivadas bajo `prefers-reduced-motion`.
- Mobile (< 768 px): la sidebar se reemplaza por pestañas inferiores.
- Fechas siempre en hora local (`YYYY-MM-DD` parseado como fecha local, nunca `new Date('YYYY-MM-DD')`, que es UTC).
- `npm test` y `npm run build` verdes al cerrar cada tarea.
- Commits con la línea `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Eventos viejos sin `hora` (todos los actuales): en la agenda del día van primero como "todo el día", no rompen el orden. Test en Task 3.
2. Tipos de evento viejos o raros (`'Exposición'`, `''`, `'tp'`): se normalizan a `otro`/`entrega` y nunca cuentan como examen. Test en Task 2.
3. Alumno sin materias cursando o sin eventos: cada pantalla muestra un estado vacío con una acción, no paneles en blanco. Test en Task 3 (`agendaDelDia` vacía) más revisión visual en Tasks 6–11.
4. Cuenta regresiva alrededor de medianoche y en zona UTC-3: "hoy" da 0 días, no -1 ni 1. Test en Task 3.
5. Abrir `/materia/[id]` de forma directa (recarga o link compartido) muestra la página completa; Escape o el fondo cierran el panel. Verificación manual en Task 8.

---

### Task 1: Tokens de diseño y tipografía

**Files:**
- Modify: `app/globals.css` (bloque `:root` y `.dark`, `@import` de fuentes)
- Modify: `app/layout.tsx` (sin cambios de lógica; solo si hace falta una clase en `<body>`)

**Interfaces:**
- Produces: variables CSS `--bg --sidebar --panel --border --ink --text --text-strong --muted --label --accent --urgent --estado-aprobada --estado-cursada --estado-cursando --estado-pendiente --font-sans --font-mono --font-logo --radius (12px) --radius-sm (8px)`. Las demás tareas usan solo estas.

- [ ] **Step 1:** Reemplazar el `@import` por Syne 800, Instrument Sans 400/500/600/700 e IBM Plex Mono 500/600. Definir `--font-sans: 'Instrument Sans'`, `--font-mono: 'IBM Plex Mono'`, `--font-logo: 'Syne'`.
- [ ] **Step 2:** Definir los valores de Global Constraints en `:root` (Libreta) y `.dark` (Nocturno). Dejar las variables viejas (`--available`, `--aprobada`, etc.) como alias de las nuevas, para que las pantallas todavía no migradas sigan funcionando.
- [ ] **Step 3:** Base: `body { font: 400 13px/1.55 var(--font-sans) }`, `h1 { 23px/600, letter-spacing -0.015em }`. Agregar la clase utilitaria `.num { font-family: var(--font-mono); font-variant-numeric: tabular-nums }` y `@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }`.
- [ ] **Step 4:** Run `npm run build`. Expected: compila.
- [ ] **Step 5:** Commit `feat: tokens Libreta/Nocturno e Instrument Sans + Plex Mono`.

### Task 2: Eventos con tipo cerrado, hora y nota

**Files:**
- Create: `supabase/migrations/20261209120000_eventos_hora_nota_tipo.sql`
- Create: `src/domain/services/eventos.ts`, `src/domain/services/eventos.test.ts`
- Modify: `src/domain/entities/Progreso.ts` (`EventoAcademico`)
- Modify: `src/application/ports/EventosRepository.ts`, `src/application/useCases/gestionarEventos.ts`, `src/infrastructure/supabase/SupabaseEventosRepository.ts`

**Interfaces:**
- Produces:
  - `type TipoEvento = 'parcial' | 'final' | 'recuperatorio' | 'entrega' | 'otro'`
  - `interface EventoAcademico { id: string; materiaId: string; nombre: string; tipo: TipoEvento; fecha: string; hora: string | null; nota: number | null }`
  - `normalizarTipoEvento(raw: string): TipoEvento`
  - `esExamen(tipo: TipoEvento): boolean`
  - `ETIQUETA_TIPO: Record<TipoEvento, string>` = `{ parcial: 'Parcial', final: 'Final', recuperatorio: 'Recuperatorio', entrega: 'Entrega', otro: 'Otro' }`
  - Port: `actualizarEvento(userId: string, eventoId: string, cambios: Partial<Omit<EventoAcademico, 'id' | 'materiaId'>>): Promise<void>`
  - Use case: `actualizarEvento(userId, eventoId, cambios, repo): Promise<void>` en `gestionarEventos.ts`

- [ ] **Step 1: Write the failing test** `eventos.test.ts`:

```ts
expect(normalizarTipoEvento('Parcial')).toBe('parcial');
expect(normalizarTipoEvento('Trabajo Práctico')).toBe('entrega');
expect(normalizarTipoEvento('tp')).toBe('entrega');
expect(normalizarTipoEvento('Recuperatorio')).toBe('recuperatorio');
expect(normalizarTipoEvento('FINAL')).toBe('final');
expect(normalizarTipoEvento('Exposición')).toBe('otro');
expect(normalizarTipoEvento('')).toBe('otro');
expect(esExamen('parcial') && esExamen('final') && esExamen('recuperatorio')).toBe(true);
expect(esExamen('entrega') || esExamen('otro')).toBe(false);
```

- [ ] **Step 2:** Run `npx vitest run src/domain/services/eventos.test.ts`. Expected: FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar en `eventos.ts`. Normaliza con minúsculas, sin acentos (`normalize('NFD')`), y matchea por prefijo: `parcial`, `final`, `recup`, (`trabajo` | `tp` | `entrega`).
- [ ] **Step 4:** Run el test. Expected: PASS.
- [ ] **Step 5:** Migración, solo aditiva:

```sql
alter table usuario_eventos add column if not exists hora time;
alter table usuario_eventos add column if not exists nota numeric(4,2) check (nota is null or nota between 1 and 10);
update usuario_eventos set tipo = case
  when lower(tipo) like 'parcial%' then 'parcial'
  when lower(tipo) like 'final%' then 'final'
  when lower(tipo) like 'recup%' then 'recuperatorio'
  when lower(tipo) like 'trabajo%' or lower(tipo) in ('tp','entrega') then 'entrega'
  else 'otro' end;
alter table usuario_eventos add constraint usuario_eventos_tipo_check
  check (tipo in ('parcial','final','recuperatorio','entrega','otro'));
```

- [ ] **Step 6:** Repositorio: `select` y `insert` con `hora` y `nota`. Al leer, `tipo: normalizarTipoEvento(fila.tipo)` (red de seguridad si la migración no corrió). Implementar `actualizarEvento` con un `update` filtrado por `id` y `user_id`.
- [ ] **Step 7:** Corregir los usos que rompe el tipo nuevo (`app/materia/[id]/page.tsx` crea con `tipo: 'Parcial'` → `'parcial'`, `hora: null`, `nota: null`; `getEventColor` en `DayAgenda.tsx` recibe `TipoEvento`). Run `npm test && npx tsc --noEmit`. Expected: verde.
- [ ] **Step 8:** Commit `feat: eventos con tipo cerrado, hora y nota`. Avisarle al dueño que la migración se aplica a mano en Supabase (ver `supabase/README.md`); no correrla contra producción.

### Task 3: Agenda del día y cuenta regresiva (dominio)

**Files:**
- Create: `src/domain/services/agenda.ts`, `src/domain/services/agenda.test.ts`
- Create: `src/domain/services/examenes.ts`, `src/domain/services/examenes.test.ts`
- Modify: `app/page.tsx` (reemplazar el armado inline de `horariosSemanales`, líneas ~76–135, por `construirHorarioSemanal`)

**Interfaces:**
- Consumes: `EventoAcademico`, `TipoEvento`, `esExamen` (Task 2); `Materia`, `DetallesMaterias`, `MateriasEstado`.
- Produces:
  - `type Dia = 'Lunes' | 'Martes' | 'Miércoles' | 'Jueves' | 'Viernes' | 'Sábado' | 'Domingo'`
  - `interface BloqueClase { id: string; materiaId: string; materia: string; dia: Dia; inicio: string; fin: string; comision: string | null; cuatrimestre: '1' | '2' | 'A' }`
  - `construirHorarioSemanal(cursando: Materia[], detalles: DetallesMaterias, cuatri: '1' | '2'): Record<Dia, BloqueClase[]>`: misma lógica que hoy en `app/page.tsx`, incluidos comisiones, `horariosCustom` y el filtro por cuatrimestre. `materia` es el nombre sin paréntesis.
  - `parseFechaLocal(iso: string): Date` y `fechaISO(d: Date): string`
  - `interface ItemAgenda { kind: 'clase' | 'evento'; materiaId: string; titulo: string; inicio: string | null; fin: string | null; tipo?: TipoEvento; estado: 'pasado' | 'ahora' | 'proximo' }`
  - `agendaDelDia(ahora: Date, horario: Record<Dia, BloqueClase[]>, eventos: EventoAcademico[], nombreDe: (materiaId: string) => string): ItemAgenda[]`. Junta las clases del día de la semana con los eventos de esa fecha. Orden: primero los eventos sin hora, después por `inicio`. `estado` se calcula contra `ahora` (una clase está "ahora" si `inicio <= hh:mm < fin`; un evento con hora es "pasado" si la hora ya pasó; un evento sin hora es siempre "proximo").
  - `diasHasta(fecha: string, hoy: Date): number` (días de calendario locales)
  - `interface ExamenProximo { evento: EventoAcademico; materia: string; dias: number }`
  - `proximosExamenes(eventos: EventoAcademico[], nombreDe: (id: string) => string, hoy: Date): ExamenProximo[]`. Solo `esExamen`, con `dias >= 0`, ordenados por `dias` y después por `hora`.

- [ ] **Step 1: Write the failing tests.**

```ts
// agenda.test.ts
const hoy = new Date(2026, 11, 9, 14, 30); // martes 9/12 14:30 local
const horario = { ...vacio, Martes: [
  { id:'a', materiaId:'am2', materia:'Análisis II', dia:'Martes', inicio:'08:00', fin:'10:00', comision:'K1', cuatrimestre:'2' },
  { id:'b', materiaId:'so', materia:'Sistemas Operativos', dia:'Martes', inicio:'14:00', fin:'16:00', comision:'K1', cuatrimestre:'2' } ] };
const ev = (o) => ({ id:'e', materiaId:'pdp', nombre:'TP2', tipo:'entrega', fecha:'2026-12-09', hora:'19:00', nota:null, ...o });
const items = agendaDelDia(hoy, horario, [ev({}), ev({ id:'f', hora:null, nombre:'Leer cap. 3', tipo:'otro' })], id => id);
expect(items.map(i => i.titulo)).toEqual(['Leer cap. 3', 'Análisis II', 'Sistemas Operativos', 'TP2']);
expect(items.map(i => i.estado)).toEqual(['proximo', 'pasado', 'ahora', 'proximo']);
expect(agendaDelDia(hoy, vacio, [], id => id)).toEqual([]);
expect(fechaISO(parseFechaLocal('2026-12-09'))).toBe('2026-12-09');

// examenes.test.ts
expect(diasHasta('2026-12-09', new Date(2026, 11, 9, 23, 59))).toBe(0);
expect(diasHasta('2026-12-10', new Date(2026, 11, 9, 0, 1))).toBe(1);
expect(diasHasta('2026-12-08', new Date(2026, 11, 9))).toBe(-1);
const lista = proximosExamenes([
  ev({ id:'1', tipo:'parcial', fecha:'2026-12-12' }), ev({ id:'2', tipo:'entrega', fecha:'2026-12-10' }),
  ev({ id:'3', tipo:'final', fecha:'2026-12-21' }), ev({ id:'4', tipo:'parcial', fecha:'2026-12-01' }) ], id => id, hoy);
expect(lista.map(e => [e.evento.id, e.dias])).toEqual([['1', 3], ['3', 12]]);
```

Además, un test de `construirHorarioSemanal` con una materia con comisión `duration: '1'`: aparece con `cuatri '1'` y no con `'2'`. Y una materia sin comisiones con `horariosCustom` cuyo día es `'Lunes (1º C)'`: cae en `Lunes`.

- [ ] **Step 2:** Run `npx vitest run src/domain/services/agenda.test.ts src/domain/services/examenes.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar ambos archivos. `diasHasta` = `Math.round((parseFechaLocal(fecha) - inicioDelDia(hoy)) / 86_400_000)`.
- [ ] **Step 4:** Run los tests. Expected: PASS.
- [ ] **Step 5:** Usar `construirHorarioSemanal` en `app/page.tsx` y borrar el bloque inline. Run `npm test && npm run build`. Expected: verde.
- [ ] **Step 6:** Commit `feat: agenda del día y cuenta regresiva como funciones de dominio`.

### Task 4: Controles propios y auditoría de controles nativos

**Files:**
- Create: `src/components/ui/Select.tsx` (reemplaza a `CustomSelect.tsx`, que se borra), `src/components/ui/DateField.tsx`, `src/components/ui/TimeField.tsx`, `src/components/ui/GradePicker.tsx`, `src/components/ui/useDismiss.ts`
- Create: `src/sinControlesNativos.test.ts`
- Modify: `app/page.tsx:259`, `app/onboarding/page.tsx:153`, `app/plan/page.tsx:617`, `app/materia/[id]/page.tsx:347,351,385`, `src/components/GradeModal.tsx:36,97`, `app/perfil/page.tsx:122,140`, y los 22 `title=` (`grep -rn " title=" app src`)

**Interfaces:**
- Produces:
  - `useDismiss(ref: RefObject<HTMLElement>, onClose: () => void, activo: boolean): void` (clic afuera + Escape)
  - `Select<T extends string>({ value, options: { value: T; label: string }[], onChange: (v: T) => void, placeholder?: string, ariaLabel: string })`: listbox con flechas, Enter y Escape
  - `DateField({ value: string /*YYYY-MM-DD*/, onChange, ariaLabel, min?: string })`: popover con grilla mensual lunes-primero, en español, que usa `parseFechaLocal`/`fechaISO` (Task 3)
  - `TimeField({ value: string /*HH:MM*/, onChange, ariaLabel, paso?: number /*minutos, default 15*/ })`: popover con columnas hora/minuto
  - `GradePicker({ value: number | null, onChange: (n: number) => void })`: grilla 1–10
  - Los errores que hoy usan `alert()` pasan a un mensaje inline en el formulario (`role="alert"`)

- [ ] **Step 1: Write the failing test** `sinControlesNativos.test.ts`. Recorre `app/` y `src/` (`.tsx`/`.ts`, excluyendo `*.test.ts`) con `fs` y espera cero coincidencias de cada patrón:

```ts
const prohibidos = [/<select[\s>]/, /type=["'](date|time|number)["']/, /\balert\(/, /\bconfirm\(/, /\bprompt\(/, /\stitle=["{]/];
expect(hallazgos).toEqual([]); // hallazgos: `${archivo}:${linea}: ${patron}`
```

- [ ] **Step 2:** Run `npx vitest run src/sinControlesNativos.test.ts`. Expected: FAIL listando las líneas de arriba.
- [ ] **Step 3:** Crear los componentes de `src/components/ui/` con los tokens de Task 1. Popovers: animación de 150 ms. Todo número en `.num`.
- [ ] **Step 4:** Reemplazar cada uso nativo por su componente. Los `title=` que eran tooltip pasan a `aria-label` (si el botón no tiene texto) o se borran.
- [ ] **Step 5:** Run `npm test && npm run build`. Expected: verde, con la auditoría en PASS.
- [ ] **Step 6:** Commit `feat: controles propios y auditoría sin controles del navegador`.

### Task 5: Shell de la app (sidebar, pestañas, transiciones)

**Files:**
- Create: `src/components/shell/Sidebar.tsx`, `src/components/shell/BottomTabs.tsx`, `src/components/shell/navegacion.ts`
- Create: `app/template.tsx`
- Modify: `src/components/LayoutClient.tsx` (reemplazar la navbar superior y las bottom tabs por el shell nuevo; conservar sesión, feedback, menú de perfil, tema y `UpdateModal`)

**Interfaces:**
- Consumes: `proximosExamenes`, `agendaDelDia` (Task 3), `usePlan()`.
- Produces:
  - `SECCIONES: { href: string; label: string; icono: ReactNode }[]` en `navegacion.ts`, en este orden: `/` Inicio, `/horario` Horario, `/examenes` Exámenes, `/plan` Plan, `/cuatrimestre` Cuatrimestre, `/perfil` Perfil
  - `useBadges(): { examenes: string | null /* "3d", "hoy" o null */; enClase: boolean }`
  - Layout: sidebar fija de 220 px a la izquierda (logo arriba, secciones, abajo el tema y la cuenta). El contenido va en `<main class="workspace">` con un máximo de 1100 px. En mobile, `BottomTabs` muestra Inicio, Horario, Exámenes y Plan, y Más (que abre Cuatrimestre, Perfil y Tema en una hoja inferior).

- [ ] **Step 1:** `navegacion.ts` + `useBadges` (usa `proximosExamenes(...)[0]?.dias`: 0 = "hoy", n = "nd"; y `enClase` = algún ítem de `agendaDelDia` con `estado === 'ahora'`).
- [ ] **Step 2:** `Sidebar` y `BottomTabs`. El ítem activo usa fondo `--ink` (claro) o `#1b2130` (oscuro). El badge de exámenes va en `.num` con color `--urgent` si faltan ≤ 3 días. `enClase` es un punto `--accent` junto a Horario.
- [ ] **Step 3:** `app/template.tsx` con `motion.div` (`initial {opacity:0, y:6}`, `animate {opacity:1, y:0}`, 200 ms). La sidebar vive en `LayoutClient`, fuera del template, así que no se re-renderiza.
- [ ] **Step 4:** Crear rutas placeholder `app/horario/page.tsx`, `app/examenes/page.tsx` y `app/cuatrimestre/page.tsx`, que renderizan solo su título (se completan en Tasks 7, 9 y 11).
- [ ] **Step 5:** Run `npm run build`. Verificar a mano con `npm run dev` que la sidebar no parpadea al navegar y que en 375 px aparecen las pestañas.
- [ ] **Step 6:** Commit `feat: shell con sidebar, pestañas móviles y transiciones`.

### Task 6: Inicio "Hoy primero"

**Files:**
- Modify: `app/page.tsx` (reescritura)
- Create: `src/components/inicio/HoyTimeline.tsx`, `src/components/inicio/CuentaRegresiva.tsx`, `src/components/inicio/SemanaTira.tsx`, `src/components/inicio/BarraCarrera.tsx`
- Delete: `src/components/DayAgenda.tsx` y su test, si queda sin usos (mover antes a `agenda.ts` lo que todavía se use, como `getColoresInhabil`)

**Interfaces:**
- Consumes: `construirHorarioSemanal`, `agendaDelDia`, `proximosExamenes`, `diasHasta` (Task 3); `abrirMateria(id)` = `router.push('/materia/' + id)` (el panel lo resuelve Task 8).
- Produces: nada que usen otras tareas.

- [ ] **Step 1:** Encabezado: fecha larga en español ("Martes 9 de diciembre") y una línea de resumen (`n clases hoy · m exámenes esta semana`).
- [ ] **Step 2:** Fila principal (grid 1.5fr / 1fr; en mobile se apila): `HoyTimeline` (hora `.num` + bloque; el ítem "ahora" con fondo `--ink`/degradado acento) y `CuentaRegresiva` (hasta 4 exámenes; número grande `.num` de 22 px más "días", o "hoy"/"mañana"; color `--urgent` si faltan ≤ 3 días; link "Ver todos" a `/examenes`).
- [ ] **Step 3:** `SemanaTira`: lunes a viernes de la semana actual (sábado si hay clase), con cantidad de clases o el nombre del examen. Hoy resaltado. Al tocar un día se ve su agenda en el timeline.
- [ ] **Step 4:** `BarraCarrera`: barra segmentada de materias con colores `--estado-*`, entrada escalonada (framer-motion, 20 ms por segmento). Se recorre con flechas y con hover; la materia y su estado se leen en una línea fija debajo (no tooltip). Clic = abrir materia.
- [ ] **Step 5:** Estados vacíos: sin clases hoy ("Hoy no cursás. Próxima clase: …" o "Elegí comisiones en Cuatrimestre"), sin exámenes ("Sin exámenes cargados · Agregar"). `AdBanner` al pie con el link "Sacar anuncios · Pro" a `/pro`.
- [ ] **Step 6:** Run `npm test && npm run build`. Revisar en claro/oscuro y a 375 px.
- [ ] **Step 7:** Commit `feat: inicio "Hoy primero" con cuenta regresiva`.

### Task 7: Pantalla Horario

**Files:**
- Modify: `app/horario/page.tsx`
- Modify: `src/components/HorarioCalendar.tsx` (restyle con tokens; recibe `Record<Dia, BloqueClase[]>`)

**Interfaces:**
- Consumes: `construirHorarioSemanal` (Task 3), `Select` (Task 4).

- [ ] **Step 1:** Mover acá el horario semanal, el filtro de cuatrimestre (`Select`, persistido en `localStorage.filtroCuatrimestre` como hoy) y el aviso de "materias sin horario". Clic en un bloque = abrir materia.
- [ ] **Step 2:** La línea de "ahora" atraviesa el día actual. Las horas van en `.num`.
- [ ] **Step 3:** Run `npm run build`. Commit `feat: horario en su propia pantalla`.

### Task 8: Materia en panel lateral

**Files:**
- Create: `src/components/materia/MateriaDetalle.tsx` (contenido extraído de `app/materia/[id]/page.tsx`)
- Create: `app/@panel/default.tsx` (`return null`), `app/@panel/(.)materia/[id]/page.tsx`, `src/components/materia/PanelLateral.tsx`
- Modify: `app/layout.tsx` (recibe `panel` y lo renderiza después de `children`), `app/materia/[id]/page.tsx` (queda como envoltorio de página completa)

**Interfaces:**
- Consumes: `DateField`, `TimeField`, `Select`, `GradePicker` (Task 4); `actualizarEvento` (Task 2); `ETIQUETA_TIPO`.
- Produces: `MateriaDetalle({ id: string, variante: 'panel' | 'pagina' })`.

- [ ] **Step 1:** Extraer `MateriaDetalle` sin cambiar el comportamiento (estado, comisión, horarios custom, eventos, dificultad).
- [ ] **Step 2:** Formulario de evento: nombre, tipo (`Select` con `ETIQUETA_TIPO`), fecha (`DateField`), hora opcional (`TimeField`). En los exámenes pasados, "Cargar nota" abre un `GradePicker` que llama `actualizarEvento(user.id, ev.id, { nota })` y después `actualizarDetalleMateria` con la lista actualizada.
- [ ] **Step 3:** `PanelLateral`: entra desde la derecha (440 px; en mobile, hoja inferior a 92 % de alto) con overlay. Escape, clic en el overlay o la ✕ cierran con `router.back()`. Usa `useDismiss`. El foco va al panel al abrir.
- [ ] **Step 4:** Verificar a mano: desde Inicio, clic en una materia abre el panel y la URL pasa a `/materia/x`; Escape vuelve con el inicio intacto; recargar en `/materia/x` muestra la página completa.
- [ ] **Step 5:** Run `npm test && npm run build`. Commit `feat: materia en panel lateral con rutas interceptadas`.

### Task 9: Pantalla Exámenes y nota para promocionar

**Files:**
- Create: `src/domain/services/promocion.ts`, `src/domain/services/promocion.test.ts`
- Create: `src/lib/reglasPromocion.ts` (lectura y escritura en `localStorage`)
- Modify: `app/examenes/page.tsx`

**Interfaces:**
- Consumes: `proximosExamenes`, `diasHasta` (Task 3); `esExamen`, `actualizarEvento` (Task 2); `GradePicker` (Task 4).
- Produces:
  - `interface ReglaPromocion { promedio: number; minimoParcial: number }`
  - `type ResultadoPromocion = { estado: 'sin-regla' } | { estado: 'promociona' } | { estado: 'imposible' } | { estado: 'necesita'; nota: number }`
  - `notaNecesaria(regla: ReglaPromocion | null, notas: (number | null)[]): ResultadoPromocion`. `notas` = notas de los parciales de la materia (`null` = sin rendir). Si no quedan parciales: `promociona` si el promedio ≥ `regla.promedio` y todas ≥ `minimoParcial`; si no, `imposible`. Si quedan: `nota = max(minimoParcial, ceil((promedio × n − suma) / restantes))`; si alguna nota ya rendida es < `minimoParcial` o `nota > 10`, `imposible`.
  - `leerReglas(): Record<string, ReglaPromocion>`, `guardarRegla(materiaId: string, regla: ReglaPromocion): void`, key `reglasPromocion`
  - `REGLA_SUGERIDA: Record<string, ReglaPromocion>` por universidad (`UTN: {promedio: 8, minimoParcial: 6}`, `UNLP: {promedio: 7, minimoParcial: 6}`). Solo precargan el formulario; sin regla guardada, el resultado es `sin-regla`.

- [ ] **Step 1: Write the failing test.**

```ts
const r = { promedio: 7, minimoParcial: 6 };
expect(notaNecesaria(null, [8, null])).toEqual({ estado: 'sin-regla' });
expect(notaNecesaria(r, [8, null])).toEqual({ estado: 'necesita', nota: 6 });
expect(notaNecesaria(r, [6, null])).toEqual({ estado: 'necesita', nota: 8 });
expect(notaNecesaria(r, [4, null])).toEqual({ estado: 'imposible' });
expect(notaNecesaria(r, [2, null, null])).toEqual({ estado: 'imposible' });
expect(notaNecesaria(r, [7, 8])).toEqual({ estado: 'promociona' });
expect(notaNecesaria(r, [9, 5])).toEqual({ estado: 'imposible' });
```

- [ ] **Step 2:** Run `npx vitest run src/domain/services/promocion.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementar `promocion.ts` y `reglasPromocion.ts`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Pantalla: dos pestañas, "Próximos" (cuenta regresiva completa, agrupada por semana) y "Notas" (por materia cursando: parciales con nota o "Cargar nota", el resultado de `notaNecesaria` en una línea como "Necesitás 8 en el 2º parcial para promocionar", y "Configurar regla" que abre un formulario con dos `GradePicker`). Botón "Agregar examen" con el mismo formulario que Task 8, más un `Select` de materia.
- [ ] **Step 6:** Tarjeta Pro bloqueada: "Recordatorios antes de cada examen" (ver Task 12).
- [ ] **Step 7:** Run `npm test && npm run build`. Commit `feat: pantalla de exámenes con nota para promocionar`.

### Task 10: Buscador Ctrl+K

**Files:**
- Create: `src/domain/services/buscador.ts`, `src/domain/services/buscador.test.ts`
- Create: `src/components/shell/Buscador.tsx`
- Modify: `src/components/shell/Sidebar.tsx` (botón "Buscar… Ctrl K"), `BottomTabs.tsx` (lupa)

**Interfaces:**
- Produces:
  - `interface ItemBusqueda { id: string; tipo: 'materia' | 'examen' | 'seccion'; titulo: string; detalle?: string; href: string }`
  - `buscar(query: string, items: ItemBusqueda[], limite = 8): ItemBusqueda[]`: sin acentos ni mayúsculas. Todas las palabras de la query tienen que aparecer. Orden: primero `titulo` que empieza con la query, después palabra que empieza, después contiene.

- [ ] **Step 1: Write the failing test.**

```ts
const items = [
  { id:'1', tipo:'materia', titulo:'Física I', href:'/materia/1' },
  { id:'2', tipo:'materia', titulo:'Análisis Matemático II', href:'/materia/2' },
  { id:'3', tipo:'examen', titulo:'Parcial Física I', href:'/examenes' },
  { id:'4', tipo:'seccion', titulo:'Horario', href:'/horario' } ];
expect(buscar('fisica', items).map(i => i.id)).toEqual(['1', '3']);
expect(buscar('mat ana', items).map(i => i.id)).toEqual(['2']);
expect(buscar('', items)).toEqual([]);
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implementar `buscar`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** `Buscador`: diálogo centrado (`Modal` existente), se abre con Ctrl/Cmd+K, flechas y Enter navegan, Escape cierra. Ítems: secciones, materias de la carrera activa y exámenes próximos. Sin query, muestra las secciones.
- [ ] **Step 6:** Run `npm test && npm run build`. Commit `feat: buscador rápido con Ctrl+K`.

### Task 11: Pantalla Cuatrimestre

**Files:**
- Create: `src/domain/services/cuatrimestre.ts`, `src/domain/services/cuatrimestre.test.ts`
- Modify: `app/cuatrimestre/page.tsx`

**Interfaces:**
- Consumes: `BloqueClase`, `construirHorarioSemanal` (Task 3); `cambiarEstadoMateria`, `actualizarDetalleMateria` (`usePlan`); `HorarioCalendar` (Task 7).
- Produces:
  - `seSuperponen(a: BloqueClase, b: BloqueClase): boolean`: mismo `dia`, `a.inicio < b.fin && b.inicio < a.fin`, y cuatrimestres compatibles (`'A'` choca con todos; `'1'` no choca con `'2'`)
  - `conflictos(bloques: BloqueClase[]): [BloqueClase, BloqueClase][]`
  - `interface Borrador { cuatri: '1' | '2'; elecciones: Record<string /*materiaId*/, string | null /*comisionId*/> }`, en `localStorage.borradorCuatrimestre`

- [ ] **Step 1: Write the failing test.**

```ts
const b = (o) => ({ id:'x', materiaId:'m', materia:'M', dia:'Lunes', inicio:'08:00', fin:'10:00', comision:null, cuatrimestre:'A', ...o });
expect(seSuperponen(b({}), b({ inicio:'09:00', fin:'11:00' }))).toBe(true);
expect(seSuperponen(b({}), b({ inicio:'10:00', fin:'12:00' }))).toBe(false);
expect(seSuperponen(b({ cuatrimestre:'1' }), b({ cuatrimestre:'2' }))).toBe(false);
expect(seSuperponen(b({}), b({ dia:'Martes' }))).toBe(false);
expect(conflictos([b({ id:'1' }), b({ id:'2', inicio:'09:30' }), b({ id:'3', dia:'Martes' })]).map(([x, y]) => [x.id, y.id])).toEqual([['1', '2']]);
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Pantalla en dos columnas. Izquierda: materias disponibles (`available`) y cursando, cada una con su `Select` de comisión; las materias sin comisiones (UNLP) muestran "Cargar horario" con `Select` de día + `TimeField`, que se guarda en `horariosCustom` al confirmar. Derecha: `HorarioCalendar` con el borrador, con los bloques en conflicto en `--urgent` y la lista de conflictos debajo. Botón "Confirmar cuatrimestre": `cambiarEstadoMateria(id, …)` a cursando más `actualizarDetalleMateria` con `comision`, para cada elección; después se borra el borrador.
- [ ] **Step 6:** Tarjeta Pro bloqueada: "Planificador avanzado: compará varios armados". Run `npm test && npm run build`. Commit `feat: armado del cuatrimestre con detección de superposición`.

### Task 12: Perfil con proyección, Pro simulado y anuncios

**Files:**
- Create: `src/domain/services/proyeccion.ts`, `src/domain/services/proyeccion.test.ts`
- Create: `src/components/pro/ProLock.tsx`, `app/pro/page.tsx`
- Modify: `app/perfil/page.tsx` (restyle + proyección)

**Interfaces:**
- Produces:
  - `proyectarEgreso(restantes: number, ritmoPorCuatri: number, hoy: Date): { anio: number; cuatri: 1 | 2 } | null`. `null` si `ritmoPorCuatri <= 0`. Cuatrimestres necesarios = `ceil(restantes / ritmo)`, contados desde el cuatrimestre actual (`getCuatrimestreActual`) incluido. `restantes === 0` devuelve el cuatrimestre actual.
  - `ProLock({ titulo: string, descripcion: string })`: tarjeta con candado y un link "Pasate a Pro" a `/pro`.
- `/pro`: lista de beneficios (recordatorios por mail, sincronización con Google Calendar, planificador avanzado, sin anuncios) y un botón "Avisame cuando esté" que solo confirma en pantalla "¡Listo! Te avisamos." (sin backend). Texto visible: "Próximamente".

- [ ] **Step 1: Write the failing test.**

```ts
const dic = new Date(2026, 11, 9); // 2º cuatri 2026
expect(proyectarEgreso(0, 3, dic)).toEqual({ anio: 2026, cuatri: 2 });
expect(proyectarEgreso(3, 3, dic)).toEqual({ anio: 2026, cuatri: 2 });
expect(proyectarEgreso(4, 3, dic)).toEqual({ anio: 2027, cuatri: 1 });
expect(proyectarEgreso(23, 4, dic)).toEqual({ anio: 2029, cuatri: 1 });
expect(proyectarEgreso(10, 0, dic)).toBeNull();
```

- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Perfil: estadísticas (`.num`), proyección ("Si mantenés este ritmo, te recibís en el 1º cuatrimestre de 2029"; ritmo = materias cursando que no son placeholder; si es 0, "Elegí qué cursar para ver tu proyección"), carreras e historial, con los tokens nuevos. `ProLock` para "Estadísticas avanzadas".
- [ ] **Step 6:** Run `npm test && npm run build`. Commit `feat: proyección de egreso y Pro simulado`.

### Task 13: Plan, onboarding, login y páginas públicas en el lenguaje nuevo

**Files:**
- Modify: `app/plan/page.tsx`, `src/components/SimuladorModal.tsx`, `src/components/GradeModal.tsx`, `app/onboarding/page.tsx`, `app/login/page.tsx`, `src/components/UpdateModal.tsx`, `src/components/ConfirmModal.tsx`, `src/components/Modal.tsx`, `app/blog/**`, `app/terminos/page.tsx`, `app/privacidad/page.tsx`

- [ ] **Step 1:** Plan: niveles como secciones con encabezado chico en mayúsculas, materias como filas o tarjetas con el color `--estado-*` en un borde izquierdo y el número de materia en `.num`. Clic = panel lateral (Task 8). Se conservan las acciones existentes (simulador, marcar aprobadas, "qué destrabo").
- [ ] **Step 2:** Modales: radio `--radius`, fondo `--panel`, entrada de 200 ms; en mobile suben desde abajo.
- [ ] **Step 3:** Onboarding y login: mismos tokens, sin cambiar el flujo. Blog, términos y privacidad: solo heredan tipografía y colores; reemplazar colores hardcodeados por variables.
- [ ] **Step 4:** Borrar los alias de variables viejas de Task 1 que hayan quedado sin uso (`grep -rn "var(--available" app src` vacío, etc.).
- [ ] **Step 5:** Run `npm test && npm run build`. Commit `feat: plan, onboarding, login y páginas públicas en el lenguaje nuevo`.

### Task 14: Verificación final

- [ ] **Step 1:** Run `npm test`. Expected: todos PASS, incluida la auditoría de controles nativos.
- [ ] **Step 2:** Run `npm run build` y `npm run lint`. Expected: sin errores.
- [ ] **Step 3:** Recorrer con `npm run dev` las secciones en claro/oscuro, a 1280 px y 375 px: con usuario sin carrera, con carrera sin cursar y con carrera con eventos.
- [ ] **Step 4:** Actualizar `ARCHITECTURE.md` (servicios nuevos, regla de controles nativos, rutas interceptadas del panel) y `CHANGELOG.md`. Commit `docs: arquitectura y changelog del rediseño`.
