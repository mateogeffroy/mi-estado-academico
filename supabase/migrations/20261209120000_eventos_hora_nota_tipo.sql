-- Eventos con hora y nota, y el tipo "recuperatorio" (rediseño "Copiloto de
-- la cursada"). Solo aditiva: no modifica datos ni quita valores del enum,
-- así que la versión anterior de la app (main) sigue funcionando igual.
--
-- `tipo` es el enum evento_tipo ('Parcial', 'Trabajo Práctico', 'Exposición',
-- 'Final', 'Otro'). La app nueva escribe con esos nombres y los traduce al
-- leer (SupabaseEventosRepository.tipoEnBase / normalizarTipoEvento).
--
-- ORDEN: aplicar ANTES de desplegar la app nueva (lee `hora` y `nota`).

alter type evento_tipo add value if not exists 'Recuperatorio';

alter table usuario_eventos add column if not exists hora time;

alter table usuario_eventos add column if not exists nota numeric(4,2)
  check (nota is null or nota between 1 and 10);
