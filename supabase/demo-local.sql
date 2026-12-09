-- Datos de prueba SOLO para la base local (no es parte de las migraciones).
-- Usuario: prueba@local.test / prueba1234 (crearlo antes; ver supabase/README.md).
-- Correr:  docker exec -i supabase_db_mi-estado-academico psql -U postgres < supabase/demo-local.sql
-- Las fechas son relativas a hoy, así que sirve cualquier día.
do $$
declare u uuid := (select id from auth.users where email = 'prueba@local.test');
begin
  if u is null then raise exception 'Falta el usuario prueba@local.test'; end if;
  delete from usuario_eventos where user_id = u;
  delete from usuario_materias where user_id = u;
  delete from usuario_carreras where user_id = u;

  insert into usuario_carreras values (u, 'utn-sistemas-2023');
  insert into usuario_materias (user_id, materia_id, estado, nota_final, dificultad, comision) values
    (u, 'UTN-F1',   'aprobada', 7, 4, null),
    (u, 'UTN-ING1', 'aprobada', 9, 1, null),
    (u, 'SIS-5',    'aprobada', 8, 3, null),
    (u, 'SIS-7',    'aprobada', 6, 4, null),
    (u, 'SIS-8',    'cursada',  null, 2, null),
    (u, 'UTN-AM1',  'cursando', null, null, 'S11 (Sistemas)'),
    (u, 'UTN-AGA',  'cursando', null, null, 'S11 (Sistemas)');
  -- Una materia sin comisión, con horario cargado a mano.
  insert into usuario_materias (user_id, materia_id, estado, horarios_custom) values
    (u, 'SIS-6', 'cursando', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'dia', (array['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'])[extract(dow from current_date)::int + 1], 'inicio', '18:00', 'fin', '21:00')));

  insert into usuario_eventos (id, user_id, materia_id, nombre, tipo, fecha, hora, nota) values
    (gen_random_uuid(), u, 'UTN-AGA', '1er parcial',        'Parcial', current_date - 20, '08:00', 7),
    (gen_random_uuid(), u, 'UTN-AM1', '1er parcial',        'Parcial', current_date - 15, '08:00', 5),
    (gen_random_uuid(), u, 'UTN-AM1', 'Recuperatorio',      'Recuperatorio', current_date, '19:00', null),
    (gen_random_uuid(), u, 'SIS-6',   'TP integrador',      'Trabajo Práctico', current_date + 2, null, null),
    (gen_random_uuid(), u, 'UTN-AGA', '2do parcial',        'Parcial', current_date + 5, '08:00', null),
    (gen_random_uuid(), u, 'SIS-6',   'Exposición del TP',  'Otro',    current_date + 9, null, null),
    (gen_random_uuid(), u, 'SIS-8',   'Final',              'Final',   current_date + 24, '14:00', null);
end $$;
