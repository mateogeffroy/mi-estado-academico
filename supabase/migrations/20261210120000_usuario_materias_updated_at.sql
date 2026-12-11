-- La app escribe usuario_materias.updated_at en cada guardado
-- (SupabaseProgresoRepository). Producción ya tiene la columna; faltaba en la
-- migración reconstruida (20260801000000), así que en una base local todo
-- guardado de una materia fallaba con "column updated_at does not exist".
-- Solo aditiva: en producción no cambia nada.
alter table usuario_materias add column if not exists updated_at timestamptz not null default now();
