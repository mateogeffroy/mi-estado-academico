-- Año en que se aprobó cada materia. La app lo completa sola al marcarla
-- aprobada (año en curso) y se puede corregir desde la nota final. Con eso
-- la proyección de egreso usa el ritmo real del último año en vez de la
-- cantidad de materias en curso. Solo aditiva: las filas existentes quedan
-- en null hasta que el usuario les ponga año.
alter table usuario_materias add column if not exists anio_aprobada smallint
  check (anio_aprobada between 1950 and 2100);
