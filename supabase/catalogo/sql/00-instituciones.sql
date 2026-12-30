-- Generado por scripts/sql-catalogo.ts. No editar a mano.
insert into universidades (id, nombre, sigla) values ('utn', 'Universidad Tecnológica Nacional', 'UTN')
  on conflict (id) do update set nombre = excluded.nombre, sigla = excluded.sigla;
insert into universidades (id, nombre, sigla) values ('unlp', 'Universidad Nacional de La Plata', 'UNLP')
  on conflict (id) do update set nombre = excluded.nombre, sigla = excluded.sigla;
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values ('utn-frlp', 'utn', 'Facultad Regional La Plata', 'La Plata', array['UTN La Plata', 'FRLP', 'Facultad Regional La Plata', 'Regional La Plata']::text[])
  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values ('unlp-informatica', 'unlp', 'Facultad de Informática', 'La Plata', array['Facultad de Informática', 'Info UNLP']::text[])
  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values ('unlp-psicologia', 'unlp', 'Facultad de Psicología', 'La Plata', array['Facultad de Psicología', 'Psico UNLP']::text[])
  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values ('unlp-ingenieria', 'unlp', 'Facultad de Ingeniería', 'La Plata', array['Facultad de Ingeniería', 'Ingeniería UNLP']::text[])
  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;
insert into facultades (id, universidad_id, nombre, ciudad, apodos) values ('unlp-artes', 'unlp', 'Facultad de Artes', 'La Plata', array['Facultad de Artes', 'Bellas Artes', 'FBA']::text[])
  on conflict (id) do update set universidad_id = excluded.universidad_id, nombre = excluded.nombre, ciudad = excluded.ciudad, apodos = excluded.apodos;
