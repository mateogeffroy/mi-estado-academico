-- Eventos con hora, nota y tipo cerrado (rediseño "Copiloto de la cursada").
-- Solo aditiva: dos columnas opcionales y la normalización de `tipo`, que
-- hasta ahora era texto libre ('Parcial', 'Trabajo Práctico', ...). La app
-- aplica la misma regla al leer (src/domain/services/eventos.ts), así que
-- puede desplegarse antes o después de esta migración.

alter table usuario_eventos add column if not exists hora time;
alter table usuario_eventos add column if not exists nota numeric(4,2)
  check (nota is null or nota between 1 and 10);

update usuario_eventos set tipo = case
  when lower(tipo) like 'parcial%' then 'parcial'
  when lower(tipo) like 'final%' then 'final'
  when lower(tipo) like 'recup%' then 'recuperatorio'
  when lower(tipo) like 'trabajo%' or lower(tipo) in ('tp', 'entrega') then 'entrega'
  else 'otro'
end;

alter table usuario_eventos add constraint usuario_eventos_tipo_check
  check (tipo in ('parcial', 'final', 'recuperatorio', 'entrega', 'otro'));
