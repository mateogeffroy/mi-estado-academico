# Limpieza de producción pendiente

## Hecho el 10 de diciembre de 2026

- Migración `20261209120000_eventos_hora_nota_tipo.sql` aplicada.
- `usuario_materias`: se borraron 14.927 filas que la app ya no leía.
  - 14.660 con ids del formato anterior al 25 de abril de 2026 (`'3'`, `'25'`,
    `'E7'`…). Los 264 usuarios afectados ya tenían su progreso con los ids
    nuevos; la última escritura de un id viejo fue la noche del cambio.
  - 267 de carreras que el usuario no tiene (`UTN-QG`, `D1001`, `M0210`…).
  - Respaldo completo de la tabla antes de borrar:
    `respaldo.usuario_materias_20261210`. Borrarlo cuando ya no haga falta:
    `drop schema respaldo cascade;`

## Pendiente

1. Comparar el esquema real de `usuario_materias`, `usuario_carreras` y
   `usuario_eventos` contra `20260801000000_tablas_de_progreso_existentes.sql`
   (reconstruida desde el código). Requiere la contraseña de la base:
   `npx supabase db dump --schema public`. Si difieren, corregir la migración
   para que la base local se parezca a producción.
2. Registrar como aplicadas en producción las migraciones que ya existen ahí
   por otros medios, si `supabase migration list` no las muestra.
3. `20260930120000_baja_de_la_capa_social.sql` es destructiva y `main` todavía
   usa esas tablas: no correrla antes de que el rediseño esté en `main`, y
   aun así es opcional.

## Notas

`usuario_eventos.tipo` es el enum `evento_tipo`. La migración del 9 dic suma
`'Recuperatorio'` sin tocar datos. `'Exposición'` queda en el enum (la app
nueva la lee como "otro" y ya no la escribe); quitarla exigiría recrear el
tipo, y no hace falta.
