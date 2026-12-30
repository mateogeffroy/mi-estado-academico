-- Prueba de permisos del catálogo. Corre todo en una transacción y deshace.
-- Uso: docker exec -i supabase_db_mi-estado-academico psql -U postgres -v ON_ERROR_STOP=1 < supabase/pruebas/catalogo_permisos.sql
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'prueba-super@example.com'),
  ('00000000-0000-0000-0000-0000000000a2', 'prueba-facultad@example.com'),
  ('00000000-0000-0000-0000-0000000000a3', 'prueba-nuevo@example.com');

insert into universidades (id, nombre, sigla) values ('pru', 'Universidad de Prueba', 'UP');
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values
  ('pru-a', 'pru', 'Facultad A', 'La Plata', '{FA}'),
  ('pru-b', 'pru', 'Facultad B', 'La Plata', '{FB}');
insert into planes (id, facultad_id, nombre, nombre_corto, anio_plan, datos, publicado) values
  ('pru-a-plan', 'pru-a', 'Plan A', 'A', 2026, '{}', false),
  ('pru-b-plan', 'pru-b', 'Plan B', 'B', 2026, '{}', true);
insert into administradores (user_id, facultad_id) values
  ('00000000-0000-0000-0000-0000000000a1', null),
  ('00000000-0000-0000-0000-0000000000a2', 'pru-a');

-- anon lee también los planes sin publicar (quien ya lo tiene lo sigue viendo).
set local role anon;
do $$ begin
  if (select count(*) from planes where id like 'pru-%') <> 2 then raise exception 'anon no lee todos los planes'; end if;
  begin
    insert into universidades (id, nombre, sigla) values ('x', 'x', 'x');
    raise exception 'anon pudo crear una universidad';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Admin de la facultad A.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
do $$
declare n int;
begin
  update planes set nombre = 'tocado' where id = 'pru-b-plan';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'admin de facultad editó un plan ajeno'; end if;
  update planes set nombre = 'propio' where id = 'pru-a-plan';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'admin de facultad no pudo editar su plan'; end if;
  if (select updated_by from planes where id = 'pru-a-plan') <> '00000000-0000-0000-0000-0000000000a2' then raise exception 'updated_by no se registró'; end if;
  begin
    insert into planes (id, facultad_id, nombre, nombre_corto, anio_plan, datos) values ('pru-b-otro', 'pru-b', 'x', 'x', 2026, '{}');
    raise exception 'admin de facultad creó un plan en otra facultad';
  exception when insufficient_privilege then null; end;
  begin
    insert into facultades (id, universidad_id, nombre) values ('pru-c', 'pru', 'C');
    raise exception 'admin de facultad creó una facultad';
  exception when insufficient_privilege then null; end;
  begin
    perform agregar_administrador('prueba-nuevo@example.com', 'pru-a');
    raise exception 'admin de facultad dio de alta un administrador';
  exception when insufficient_privilege then null; end;
  if (select count(*) from administradores) <> 1 then raise exception 'admin de facultad ve administradores ajenos'; end if;
end $$;
reset role;

-- Superadmin.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$
declare n int;
begin
  update planes set nombre = 'super' where id = 'pru-b-plan';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'superadmin no pudo editar un plan'; end if;
  insert into facultades (id, universidad_id, nombre) values ('pru-c', 'pru', 'C');
  perform agregar_administrador('prueba-nuevo@example.com', 'pru-c');
  if not exists (select 1 from administradores where facultad_id = 'pru-c') then raise exception 'superadmin no pudo dar de alta'; end if;
  begin
    perform agregar_administrador('no-existe@example.com', 'pru-c');
    raise exception 'alta de un mail inexistente no falló';
  exception when no_data_found then null; end;
end $$;
reset role;

\echo 'catalogo_permisos: OK'
rollback;
