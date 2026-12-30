-- Materia cursada (sin final) que se vuelve a cursar, por ejemplo para
-- promocionarla. El estado queda en 'cursada' para no romper las
-- correlatividades de lo que depende de ella; esta marca la suma al horario,
-- al inicio y a Eventos como si estuviera en curso. Solo aditiva.
alter table usuario_materias add column if not exists recursando boolean not null default false;
