-- Tablas de progreso que la app usa desde antes de versionar el esquema.
-- En producción se crearon a mano desde el dashboard; esta migración existe
-- para que `supabase start` / `db reset` levanten una base local completa.
--
-- RECONSTRUIDA DESDE EL CÓDIGO (src/infrastructure/supabase/*Repository.ts),
-- no desde un dump: tipos, defaults y policies de producción pueden diferir.
-- Con la contraseña de la base, `npx supabase db dump --schema public` da el
-- esquema real para compararlo.
--
-- `if not exists` en todo: correrla contra producción no cambia nada.

create table if not exists usuario_carreras (
  user_id uuid not null references auth.users(id) on delete cascade,
  carrera_id text not null,
  primary key (user_id, carrera_id)
);

create table if not exists usuario_materias (
  user_id uuid not null references auth.users(id) on delete cascade,
  materia_id text not null,
  estado text not null,
  nota_final numeric,
  dificultad smallint,
  comision text,
  horarios_custom jsonb not null default '[]'::jsonb,
  primary key (user_id, materia_id)
);

-- `tipo` es un enum en producción (verificado el 9 dic 2026 con
-- enum_range(null::evento_tipo) e information_schema.columns).
do $$
begin
  if not exists (select 1 from pg_type where typname = 'evento_tipo') then
    create type evento_tipo as enum ('Parcial', 'Trabajo Práctico', 'Exposición', 'Final', 'Otro');
  end if;
end $$;

-- Sin default en id: la app lo genera en el cliente, como en producción.
create table if not exists usuario_eventos (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  materia_id text not null,
  nombre text not null,
  tipo evento_tipo not null,
  fecha date not null,
  created_at timestamptz not null default now()
);

alter table usuario_carreras enable row level security;
alter table usuario_materias enable row level security;
alter table usuario_eventos enable row level security;

do $$
declare t text;
begin
  foreach t in array array['usuario_carreras', 'usuario_materias', 'usuario_eventos'] loop
    if not exists (select 1 from pg_policies where tablename = t and policyname = t || '_propias') then
      execute format(
        'create policy %I on %I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',
        t || '_propias', t);
    end if;
  end loop;
end $$;
