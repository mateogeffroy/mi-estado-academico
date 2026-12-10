# Limpieza de producción pendiente

Cosas a resolver en la base de producción **después** de desplegar el
rediseño "Copiloto de la cursada". Ninguna se hizo todavía.

## 0. Antes de desplegar

1. Aplicar `supabase/migrations/20261209120000_eventos_hora_nota_tipo.sql`
   **antes** de subir la app nueva (sin las columnas `hora`/`nota` la carga
   del estado académico falla y se ve "Servidores en mantenimiento").
2. Comparar el esquema real de `usuario_materias`, `usuario_carreras` y
   `usuario_eventos` contra `20260801000000_tablas_de_progreso_existentes.sql`
   (reconstruida desde el código). Requiere la contraseña de la base:
   `npx supabase db dump --schema public`. Si difieren, corregir la migración
   para que la base local se parezca a producción.
3. Registrar como aplicadas en producción las migraciones que ya existen ahí
   por otros medios, si `supabase migration list` no las muestra.

## 1. Filas de `usuario_materias` con ids viejos

Visto en la cuenta del dueño (9 dic 2026), probablemente en otras también:
conviven filas con el id actual (`SIS-25`, `SIS-E14`) y con un formato
anterior (`'3'`, `'18'`, `'25'`, `'E7'`, `'PPS'`, `'QMC'`, `'SDR'`,
`'REQ3'`…). Varias viejas dicen `cursando` aunque la actual no.

Medir primero:

```sql
select materia_id, count(*) from usuario_materias
where materia_id ~ '^(\d+|E\d+|PPS|QMC|SDR|REQ\d+)$'
group by 1 order by 2 desc;
```

Después decidir: borrarlas, o migrar el estado al id nuevo cuando la fila
nueva no exista. Hace falta el mapeo viejo→nuevo de cada carrera.

## 2. Materias de carreras que el usuario ya no tiene

Filas como `M0210`, `D1001`, `F1301`, `I1001`, `I1101`, `I1166` (algunas en
`cursando`) sin la carrera correspondiente en `usuario_carreras`. Es la
limitación del borrado por prefijo descrita en `ARCHITECTURE.md`. Medir:

```sql
select um.user_id, um.materia_id, um.estado
from usuario_materias um
where not exists (
  select 1 from usuario_carreras uc
  join materias m on m.carrera_id::text = uc.carrera_id  -- ajustar al esquema real
  where uc.user_id = um.user_id and m.codigo = um.materia_id
);
```

(La consulta depende de cómo se vincule el catálogo relacional con los ids
de texto; revisarla contra el esquema antes de correrla.)

## 3. Tipos de evento

`usuario_eventos.tipo` es el enum `evento_tipo`. La migración del 9 dic suma
`'Recuperatorio'` sin tocar datos. `'Exposición'` queda en el enum (la app
nueva la lee como "otro" y ya no la escribe); quitarla exigiría recrear el
tipo, y no hace falta.
