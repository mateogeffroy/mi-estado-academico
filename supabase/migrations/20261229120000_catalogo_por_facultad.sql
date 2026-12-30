-- Catálogo por facultad: universidades, facultades (con apodos para el
-- buscador), planes de estudio como documento JSON y administradores.
--
-- Reemplaza las tablas de 20260809081332_catalogo.sql, que la app nunca usó:
-- su contenido era una copia del catálogo en código y se vuelve a cargar con
-- supabase/catalogo/sql/*.sql. Los ids de plan ('utn-sistemas-2023') y los
-- códigos de materia ('SIS-01') no cambian, así que usuario_carreras,
-- usuario_materias y progreso_usuarios siguen funcionando sin migrar nada.

drop table if exists comision_horarios, comisiones, correlatividades, materias, carreras, universidades cascade;
drop type if exists tipo_correlatividad;

create table universidades (
  id text primary key,          -- 'utn', 'unlp'
  nombre text not null,
  sigla text not null
);

create table facultades (
  id text primary key,          -- 'utn-frlp', 'unlp-informatica'
  universidad_id text not null references universidades(id) on delete restrict,
  nombre text not null,
  ciudad text,
  apodos text[] not null default '{}'  -- cómo la busca la gente: 'UTN La Plata', 'FRLP'
);
create index idx_facultades_universidad on facultades(universidad_id);

create table planes (
  id text primary key,          -- mismo id que guarda usuario_carreras
  facultad_id text not null references facultades(id) on delete restrict,
  nombre text not null,
  nombre_corto text not null,
  anio_plan integer,
  datos jsonb not null,         -- { careerInfo, SUBJECTS, ELECTIVAS } (forma de CareerData)
  publicado boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
create index idx_planes_facultad on planes(facultad_id);

-- facultad_id null = superadmin.
create table administradores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  facultad_id text references facultades(id) on delete cascade
);

create or replace function es_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores where user_id = auth.uid() and facultad_id is null);
$$;

create or replace function administra_facultad(f text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores where user_id = auth.uid() and (facultad_id is null or facultad_id = f));
$$;

create or replace function agregar_administrador(email text, facultad text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  if not es_superadmin() then
    raise exception 'Solo el superadmin da de alta administradores' using errcode = 'insufficient_privilege';
  end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(agregar_administrador.email);
  if uid is null then
    raise exception 'No hay una cuenta registrada con ese mail' using errcode = 'no_data_found';
  end if;
  insert into administradores (user_id, facultad_id) values (uid, facultad)
    on conflict (user_id) do update set facultad_id = excluded.facultad_id;
end $$;

revoke execute on function agregar_administrador(text, text) from public, anon;
grant execute on function agregar_administrador(text, text) to authenticated;

create or replace function planes_auditoria() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;

create trigger planes_auditoria before insert or update on planes
  for each row execute function planes_auditoria();

alter table universidades enable row level security;
alter table facultades enable row level security;
alter table planes enable row level security;
alter table administradores enable row level security;

-- Lectura pública. Los planes se leen aunque no estén publicados: quien ya
-- tiene la carrera la sigue viendo; el filtro "publicado" lo aplica el índice.
create policy "universidades: lectura" on universidades for select using (true);
create policy "facultades: lectura" on facultades for select using (true);
create policy "planes: lectura" on planes for select using (true);
create policy "administradores: el propio o todos para el superadmin" on administradores
  for select using (user_id = auth.uid() or es_superadmin());

create policy "universidades: escribe el superadmin" on universidades
  for all using (es_superadmin()) with check (es_superadmin());
create policy "facultades: escribe el superadmin" on facultades
  for all using (es_superadmin()) with check (es_superadmin());
create policy "planes: escribe quien administra la facultad" on planes
  for all using (administra_facultad(facultad_id)) with check (administra_facultad(facultad_id));

grant select on universidades, facultades, planes to anon, authenticated;
grant insert, update, delete on universidades, facultades, planes to authenticated;
grant select on administradores to authenticated;
