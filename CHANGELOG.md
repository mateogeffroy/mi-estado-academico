# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Unreleased] - Rediseño "Copiloto de la cursada"

### Added
- **Inicio "Hoy primero"**: el día como línea de tiempo con la clase en curso
  resaltada, cuenta regresiva de exámenes, tira de la semana (tocá un día para
  ver su agenda) y la barra de materias de la carrera.
- **Sidebar con datos vivos** (días al próximo examen, punto de "en clase") y
  pestañas inferiores en el celular. Transiciones entre secciones.
- **Materia en panel lateral**: se abre encima de la vista actual y se cierra
  sin perder el lugar. `/materia/[id]` sigue funcionando como página.
- **Buscador Ctrl+K** de materias, exámenes y secciones.
- **Horario** en su propia pantalla, con línea de "ahora" y navegación por
  semanas.
- **Exámenes**: cuenta regresiva agrupada por semana, notas por parcial y "qué
  nota necesitás para promocionar" según la regla que cargás.
- **Cuatrimestre**: elegí qué cursar y en qué comisión, mirá cómo queda la
  semana, con superposiciones marcadas, y confirmalo.
- **Proyección de egreso** en el perfil.
- **Pro (próximamente)**: recordatorios, Google Calendar, planificador
  avanzado y sin anuncios, con candado y pantalla de aviso.
- Eventos con hora y nota, y tipo cerrado (en la base se guarda con los
  nombres del enum `evento_tipo`; se suma `Recuperatorio`). Migración
  `20261209120000_eventos_hora_nota_tipo.sql`, solo aditiva, que se aplica a
  mano **antes** de desplegar la app.
- Tres carreras nuevas de UTN, Plan 2026: **Licenciatura en Inteligencia
  Artificial** (Ord. 2188/2189), **Licenciatura en Seguridad Informática**
  (Ord. 2190/2191) y **Licenciatura en Ciencia de Datos** (Ord. 2194/2195),
  con su plan de estudios y su régimen de correlatividades completo. Las
  materias que los Anexos II/III de esas ordenanzas declaran equivalentes u
  homogéneas con Ingeniería en Sistemas comparten su id ('SIS-*', 'UTN-*'),
  así que el progreso ya cargado en Sistemas aparece aprobado en las
  licenciaturas. Todavía sin comisiones: los planes son de Rectorado y no hay
  horarios de cátedra.
- `src/lib/data/registry.test.ts`: chequeo de integridad del catálogo entero
  (ids únicos por carrera, correlativas que apuntan a materias existentes,
  nombre corto y prefijo presentes para toda carrera del registry).

### Changed
- Nuevo lenguaje visual: claro "Libreta" y oscuro "Nocturno", Instrument Sans +
  IBM Plex Mono.
- Ningún control nativo del navegador: selector, fecha, hora, nota y
  confirmaciones son componentes propios, con un test que lo controla.
- `app/plan/page.tsx` usa `NOMBRES_CARRERAS` del registry en vez de mantener
  su propia copia de la tabla.

### Fixed
- Las fechas de hoy ya no se calculan en UTC (en Argentina caían el día
  anterior después de las 21).
- Guardar varias materias seguidas ya no pisa los cambios anteriores en
  pantalla.
- Borrar una carrera ya no se lleva puesto el progreso de otra que comparte
  esos ids: `borrarCarrera` saltea el borrado por prefijo si alguna carrera
  que queda usa materias con ese prefijo. Antes de las licenciaturas 2026 no
  pasaba, porque ninguna carrera compartía el prefijo de otra.

## [2.2.0] - 2026-09-04

### Added
- **Red social**: búsqueda de compañeros por nombre (dentro de la propia
  carrera, ignorando acentos), solicitudes de amistad, listado de amigos y
  bloqueo de usuarios. El perfil público muestra sólo nombre, carrera y las
  comisiones que se cursan; nunca notas, promedio ni horarios.
- **Gente por materia**: en cada materia, los amigos y los compañeros que
  cursan en la comisión elegida, con los mismos botones de agregar y aceptar.
- **Apuntes por materia**: subida de resúmenes, ejercicios resueltos y código
  (pdf, md, txt, docx, hasta 10 MB), con visibilidad para todos o sólo para
  los amigos del autor. Los archivos viven en un bucket privado de Supabase y
  las policies del bucket replican las de la tabla, así que ver el archivo
  requiere lo mismo que ver el apunte.
- **Sección "Hoy" en el inicio**: fecha, clases del día y sus eventos, arriba
  de la grilla semanal.
- Badge de solicitudes de amistad sin responder en el nav y en la tab bar,
  actualizado por realtime y apagado al abrir la pestaña de solicitudes.
- Controles de privacidad en Mi Perfil: aparecer o no en las búsquedas, y
  baja de los avisos por mail.
- `scripts/enviar-anuncio.ts` para avisar por mail de las funciones nuevas,
  respetando la baja.

### Changed
- **Grilla horaria**: se reemplaza el eje de horas por siete columnas, una por
  día, con tarjetas de alto automático. El nombre de la materia ya no queda
  cortado ni se desborda sobre los bloques vecinos. Las flechas dobles mueven
  la semana y las simples el día marcado, sin reordenar las columnas.
- Los colores por cuatrimestre vuelven al borde de cada tarjeta (verde 1º,
  rojo 2º, azul anuales) y las etiquetas de evento muestran sólo el tipo.
- Tipografía centralizada en variables (`--font-sans`, `--font-mono`,
  `--font-display`): Inter para texto, Roboto Mono para números, Syne queda
  reservada al logo.
- La bottom tab bar se despega más del borde inferior, para que los botones
  nativos del teléfono no la tapen.
- Login: las columnas dejan de recortarse en pantallas de 768px de alto y el
  botón de Google queda blanco en los dos temas.
- Términos y política de privacidad: qué ven los demás, cómo ocultarse y
  responsabilidad sobre el material subido.

### Removed
- Tour de bienvenida del inicio y el botón "?" del nav que abría las
  novedades.
- Componentes sin uso: `AnimatedList`, `CountUp`, `MiniCalendar` y el CSS
  muerto asociado.

## [2.1.0] - 2026-08-09

### Added
- Domingo en la grilla del Horario Semanal y en la agenda mobile: antes la
  semana cortaba en sábado, así que si el día actual caía domingo no
  aparecía en ningún lado.
- Bottom tab bar mobile-first (Inicio, Plan, Blog, Perfil), pensada para
  navegarse con el pulgar como una app nativa.

### Changed
- El menú hamburguesa + drawer lateral en mobile se reemplaza por la bottom
  tab bar. El avatar (Mi Perfil / Cerrar Sesión) y, sin sesión, los botones
  de Blog/Login, quedan visibles en el header también en mobile.
- La stats-bar de Plan de Estudios y el botón de scroll-to-top se corren
  hacia arriba en mobile para no quedar tapados por la tab bar nueva.

## [2.0.0] - 2026-08-09

Primera versión formalmente versionada del proyecto tras una auditoría
completa (Fases 0 a 11).

### Added
- **Arquitectura hexagonal**: dominio puro (`src/domain`), casos de uso
  (`src/application/useCases`) sobre puertos (`src/application/ports`),
  adaptadores de Supabase (`src/infrastructure`). Ver `ARCHITECTURE.md`.
- **Catálogo relacional preparado** en `supabase/migrations/` (aditivo, sin
  aplicar todavía a producción — ver `ARCHITECTURE.md`).
- **49 tests** (Vitest) sobre servicios de dominio y casos de uso, incluida
  la cascada de borrado de carrera y la máquina de estados de progreso.
- **Observabilidad de producción**: Sentry (errores, tracing con spans por
  caso de uso, tunnel anti-adblock) + Vercel Speed Insights, cubriendo
  Rate/Errors/Duration end-to-end.
- Plan de Estudios: acordeón de niveles con progressive disclosure, y el
  hint "¿Qué destrabo?" al aprobar/cursar una materia.
- Sistema de diseño mínimo: modal compartido, confirmación de borrado
  consistente, tokens de color/tipografía centralizados.

### Changed
- Home: horario semanal y lista de "Materias" unificados bajo un solo
  filtro de cuatrimestre (antes había dos toggles redundantes); agenda
  vertical por día en mobile en vez de una grilla con scroll horizontal;
  aviso de materias cursando sin horario cargado.
- Vista de materia: "Horarios de Cursada" pasa a ser la sección principal
  (antes era secundaria detrás de un formulario de evento siempre
  expandido); los formularios de agendar evento / agregar horario ahora son
  colapsables.
- El color de cuatrimestre deja de mostrarse como badge de color y pasa a
  texto plano en toda la app, para no colisionar con los colores de estado
  de progreso y tipo de evento.

### Fixed
- Auditoría de comentarios: se eliminan comentarios decorativos que solo
  repetían lo que el código ya decía; los pocos que explicaban una decisión
  real quedan reescritos sin el ruido.
