-- Eventos con hora, nota y tipo cerrado (rediseño "Copiloto de la cursada").
-- Solo aditiva: dos columnas opcionales y la normalización de `tipo`, que
-- hasta ahora era texto libre ('Parcial', 'Trabajo Práctico', ...).
--
-- ORDEN DE DESPLIEGUE: aplicar ESTA migración ANTES de desplegar la app
-- nueva, que lee y escribe `hora` y `nota` (sin las columnas, la carga del
-- estado académico falla). La app vieja sigue funcionando después: no hay
-- CHECK sobre `tipo` todavía, así que puede seguir guardando texto libre, y
-- la app nueva lo normaliza al leer (src/domain/services/eventos.ts).
-- El CHECK va en una migración posterior, cuando no queden clientes viejos:
--   alter table usuario_eventos add constraint usuario_eventos_tipo_check
--     check (tipo in ('parcial', 'final', 'recuperatorio', 'entrega', 'otro'));
-- (correr antes este mismo update para limpiar lo que entró en el medio).

alter table usuario_eventos add column if not exists hora time;
alter table usuario_eventos add column if not exists nota numeric(4,2)
  check (nota is null or nota between 1 and 10);

-- Misma regla que normalizarTipoEvento: sin espacios, sin acentos, minúsculas.
update usuario_eventos set tipo = case
  when t like 'parcial%' then 'parcial'
  when t like 'final%' then 'final'
  when t like 'recup%' then 'recuperatorio'
  when t like 'trabajo%' or t like 'entrega%' or t = 'tp' then 'entrega'
  else 'otro'
end
from (select id as eid, translate(lower(trim(tipo)), 'áéíóú', 'aeiou') as t from usuario_eventos) n
where usuario_eventos.id = n.eid;
