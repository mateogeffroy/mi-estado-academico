# Rediseño "Copiloto de la cursada" — diseño

Fecha: 2026-12-09 · Branch: `feat/redisenio-claude2` (desde `develop`)

## Intención y por qué

Mi Estado Académico hoy se usa para consultar horarios, mirar el estado de las
materias y, a lo sumo, registrar exámenes. Es un uso esporádico. El objetivo
del dueño es **facturar** con el proyecto (suscripción y/o anuncios con pago
para sacarlos), y para eso el alumno tiene que **volver seguido**. El rediseño
convierte la app de "un lugar donde registro mi carrera" en "lo que abro todos
los días para saber qué tengo": un copiloto de la cursada.

Un intento anterior de rediseño (perdido, nunca se pusheó) falló en tres cosas
que este diseño tiene que resolver:

1. La información no se veía ordenada en pantalla.
2. El foco visual era raro por la tipografía (serif en títulos que robaban la
   mirada).
3. La navegación no era dinámica.

Lo que sí funcionó y se conserva: la **sidebar**, y la **barra de materias** en
el inicio (ayuda visual linda de ver).

## Metas

- Uso de webapp: información bien ordenada, jerarquía clara, cada pantalla
  responde una pregunta.
- Inicio centrado en **hoy**: el día como línea de tiempo + **cuenta regresiva**
  de exámenes al costado (el dueño la destacó explícitamente) + tira chica de
  la semana + barra de materias.
- Navegación dinámica (ver abajo).
- Funciones nuevas que generen recurrencia: sección Exámenes, sección
  Cuatrimestre, proyección de egreso.
- Lugar visible para el modelo pago: funciones "Pro" con candado y pantalla de
  upgrade simulada.
- Lindas animaciones, tipografía elegante, "tradicional pero moderna".

## No-metas

- Cobrar de verdad: sin Mercado Pago, sin tabla de suscripciones, sin control
  de acceso real. El Pro es una maqueta (proyecto aparte, después de validar
  retención).
- Recordatorios reales (mail/push) y sincronización real con Google Calendar:
  se muestran como funciones Pro bloqueadas, no se implementan.
- Cambiar el logo/marca (texto "mi estado académico" en Syne): queda igual.
- Migrar el catálogo a Supabase (ver ARCHITECTURE.md): fuera de alcance.
- Blog, términos, privacidad: solo heredan el nuevo look, sin rediseño propio.

## Anti-metas (fracaso aunque funcione)

- Cualquier control nativo del navegador: `<select>`, `<input type="date|time|number">`,
  `alert()`, `confirm()`, `prompt()`, tooltips por `title=`. **Regla del
  proyecto.** Todo con componentes propios.
- Títulos o decoración que compitan con los datos por la atención.
- Pantallas que sean un rejunte de secciones sin jerarquía.
- Que el Pro simulado parezca roto o engañoso: tiene que decir claro "próximamente".

## Restricciones

- Next 16 (app router) + React 19 + Tailwind 4 + framer-motion (ya instalado).
  No agregar dependencias salvo necesidad clara.
- Respetar la arquitectura hexagonal (`src/domain`, `src/application`,
  `src/infrastructure`, `src/context/PlanContext.tsx`). Lógica nueva pura
  (cuenta regresiva, superposición de horarios, proyección) va en
  `src/domain/services` con su `*.test.ts`.
- Los tests existentes (`npm test`) y `npm run build` tienen que quedar verdes.
- Modo claro y oscuro vía `next-themes` (ya existe).
- Mobile: la sidebar se reemplaza por pestañas inferiores.

## Enfoques considerados

| Enfoque | Qué es | Trade-off |
|---|---|---|
| **A. Copiloto de la cursada** (elegido) | Inicio = hoy/semana/exámenes; Pro = recordatorios, Calendar, planificador, sin anuncios | Uso diario, encaja con lo que el alumno ya hace (horarios, exámenes). Requiere horarios al día |
| B. Planificador de carrera | Centro en el plan y escenarios de egreso | Mucho valor por visita pero 2–3 visitas por cuatrimestre: poca recurrencia para monetizar |
| C. Comunidad | Apuntes, dificultad, gente por materia | Necesita masa crítica; ya existe la branch `rediseno/01-sacar-social` que fue en dirección contraria |

El dueño eligió **A**.

## Decisiones del dueño (tomadas con mockups)

### Layout del inicio — "Hoy primero"

```
┌ sidebar ┬──────────────────────────────────────────────┐
│ logo    │ Martes 9 de diciembre                        │
│ Inicio  │ 2 clases hoy · 1 examen esta semana          │
│ Horario │ ┌ HOY ───────────────────┐ ┌ CUENTA REGR. ─┐ │
│ Exámen 3d│ 08:00 Análisis II       │ │ Parcial SO  3d│ │
│ Plan    │ │ 14:00 ▌Ahora · SO       │ │ Final Fís. 12d│ │
│ Cuatrim.│ │ 19:00 Entrega TP2       │ │ Recup. AM 20d │ │
│ Perfil  │ └─────────────────────────┘ └───────────────┘ │
│         │ [Lun 2][Mar 3][Mié 1][Jue Parcial][Vie 1]    │
│         │ Tu carrera · 18 de 41  ▮▮▮▮▮▮▮▮▯▯▯▯▯▯         │
└─────────┴──────────────────────────────────────────────┘
```

### Estilo

- **Modo claro "Libreta"**: fondo papel `#f6f3ee`, sidebar `#efeae2`, tarjetas
  `#fbf9f5`, bordes `#e4ddd2`, tinta azul marino `#1f2a44` (texto fuerte, ítem
  activo, bloque "ahora"), texto `#3d3a35`, secundario `#7a7368`, etiquetas
  `#a39a8c`, urgencia `#c2410c`.
- **Modo oscuro "Nocturno"**: fondo `#0e1116`, sidebar `#12161d`, tarjetas
  `#151a22`, bordes `#1f2530`, texto `#a8b0bd`, fuerte `#f1f4f8`, secundario
  `#6b7484`, acento "ahora" `#60a5fa` (degradado azul), urgencia `#fb923c`.
- **Tipografía (ambos modos)**: Instrument Sans (interfaz, títulos en peso
  600), **IBM Plex Mono** para todo dato numérico (horas, días restantes,
  notas, contadores). El logo sigue en Syne 800.
- Los números son el foco visual; los títulos acompañan.
- Etiquetas de sección: mayúsculas chicas con tracking, color apagado.

### Navegación dinámica (propuesta aprobada)

- Transiciones suaves entre secciones con framer-motion; la sidebar no se
  re-renderiza, solo el área de contenido.
- **Una materia se abre en un panel lateral** encima de la vista actual (desde
  inicio, horario, plan o exámenes) y se cierra sin perder el lugar. La ruta
  `/materia/[id]` sigue existiendo para links directos.
- **Buscador rápido Ctrl+K** (lupa en mobile): materias, exámenes, secciones.
- **Sidebar con datos vivos**: "Exámenes · 3d" (días al próximo examen),
  "Horario" marca si hay clase ahora.

### Secciones (sidebar)

Inicio · Horario · Exámenes (nueva) · Plan · Cuatrimestre (nueva) · Perfil.

### Funciones nuevas (aprobadas)

- **Exámenes**: lista con cuenta regresiva, registro de notas, "qué nota
  necesitás para promocionar".
- **Cuatrimestre**: elegir qué cursar, ver comisiones sin superposición,
  simular el horario resultante.
- **Proyección**: "a este ritmo te recibís en 20XX" en Perfil.
- **Pro simulado**: recordatorios, sync con Google Calendar, planificador
  avanzado, sin anuncios — con candado y pantalla "Pasate a Pro" que dice
  "próximamente".

## Qué queda a criterio del builder

- Escala tipográfica exacta, espaciados, radios (partiendo de los mockups:
  base ~13px, h1 ~23px, radios 10–12px).
- Coreografía de animaciones (siempre cortas, respetar `prefers-reduced-motion`).
- Componentes propios faltantes (date picker, time picker, etc.) reutilizando
  `CustomSelect`, `Modal`, `ConfirmModal` donde existan.
- Cómo se ve el estado vacío de cada pantalla (alumno sin materias cursando,
  sin exámenes).
- Orden de implementación.

## Decisiones tomadas por el diseñador (corregibles)

- **Nota para promocionar**: no hay datos de promoción en el catálogo. Cada
  alumno carga por materia el umbral de promoción y el mínimo por parcial, con
  valores por defecto editables según universidad. La función de dominio
  calcula la nota que falta en los exámenes restantes. Si la materia no tiene
  umbral cargado, se muestra "configurá la regla de promoción", nunca un número
  inventado.
- **Cuatrimestre sin comisiones (UNLP)**: el alumno carga los horarios a mano
  (`horariosCustom`, que ya existe). La sección no se oculta.
- **Simulación del cuatrimestre**: el borrador vive en `localStorage`. Al
  confirmarlo se usan las acciones existentes (`cambiarEstadoMateria` a
  `cursando` y `actualizarDetalleMateria` con `comision`). No hace falta
  persistencia nueva.
- **Proyección de egreso**: no hay fechas de aprobación. El ritmo es la cantidad
  de materias que el alumno cursa este cuatrimestre (o, si no cursa ninguna,
  el ritmo del plan). Con eso se proyecta sobre las materias que faltan. El texto
  lo aclara: "si mantenés este ritmo". Sin migración.
- **Anuncios**: `AdBanner` sigue para usuarios gratis, en un solo lugar
  discreto (al pie del inicio) con el link "Sacar anuncios · Pro".

## Base y datos (decididos por el dueño)

- **Base: `develop`** (sin capa social ni apuntes; decisión previa del dueño).
  Branch nueva `feat/redisenio-claude2`; el dueño va a comparar contra otros
  intentos y quedarse con el que más le guste.
- **Migración de `usuario_eventos` aprobada**: columnas opcionales `hora`
  (time) y `nota` (numeric), y `tipo` cerrado: `parcial`, `final`,
  `recuperatorio`, `entrega`, `otro` (los valores libres existentes se mapean,
  lo desconocido va a `otro`). Solo aditiva y nullable. Cuenta como examen todo
  menos `entrega` y `otro`. El dueño quiere optimizar la base, así que nada de
  tablas nuevas para esto; se evalúa con el uso real.
