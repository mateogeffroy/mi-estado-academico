-- DESTRUCTIVO. Da de baja la capa social: borra los datos de amistades,
-- bloqueos, perfiles públicos y apuntes, y el bucket con los archivos.
--
-- NO hace falta correrlo para que la app funcione: el código ya no usa nada
-- de esto, así que las tablas pueden quedar ahí sin molestar. Corrido el
-- script, los apuntes que haya subido la gente se pierden y no hay vuelta
-- atrás.
--
-- Antes de ejecutarlo:
--   1. Revisar si hay apuntes que valga la pena bajar:
--        select count(*), sum(tamano) from apuntes;
--   2. Descargarlos del bucket desde el panel de Supabase si interesan.
--
-- El orden importa: primero lo que depende de otra cosa.

-- Vistas y función auxiliar
drop view if exists perfiles_buscables;
drop view if exists comisiones_publicas;

-- Archivos y metadatos de apuntes
drop policy if exists "apuntes: subir a la carpeta propia" on storage.objects;
drop policy if exists "apuntes: leer el archivo de un apunte visible" on storage.objects;
drop policy if exists "apuntes: borrar el archivo propio" on storage.objects;
-- Storage nuevo prohíbe borrar sus tablas por SQL. En producción esto ya
-- corrió; en una base local nueva el bucket está vacío y puede quedar.
do $$
begin
  delete from storage.objects where bucket_id = 'apuntes';
  delete from storage.buckets where id = 'apuntes';
exception when insufficient_privilege then
  raise notice 'bucket apuntes no borrado (Storage no permite borrarlo por SQL)';
end $$;
drop table if exists apuntes;

-- Relaciones entre usuarios
drop table if exists bloqueos cascade;
drop table if exists amistades cascade;
drop function if exists hay_bloqueo(uuid, uuid);
drop function if exists cortar_amistad_al_bloquear();

-- Perfil público
drop trigger if exists on_auth_user_created_perfil_publico on auth.users;
drop function if exists crear_perfil_publico();
drop table if exists perfiles_publicos;
drop function if exists inmutable_unaccent(text);
