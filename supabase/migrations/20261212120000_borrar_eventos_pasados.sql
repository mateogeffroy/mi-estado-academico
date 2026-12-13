-- Los eventos (parciales, entregas, finales) no se guardan como historial:
-- tres días después de su fecha se borran de verdad (delete físico), para
-- que la tabla no crezca. pg_cron corre el borrado todos los días a las
-- 06:00 UTC (03:00 en Argentina). cron.schedule con el mismo nombre
-- reemplaza el trabajo, así que correr esto dos veces no lo duplica.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'borrar-eventos-pasados',
  '0 6 * * *',
  $$delete from public.usuario_eventos where fecha < current_date - 3$$
);
