'use client';

import { useEffect, useState } from 'react';
import { cargarIndice } from './cliente';

export interface GrupoPlanes { id: string; titulo: string; planes: { id: string; nombre: string; anio: number | null }[] }

// Los planes publicados agrupados por facultad, para las listas de login y
// landing. Lee /api/catalogo (cacheado en el borde), así una carrera nueva
// aparece sin volver a desplegar.
export function usePlanesPorFacultad(): GrupoPlanes[] | null {
  const [grupos, setGrupos] = useState<GrupoPlanes[] | null>(null);
  useEffect(() => {
    cargarIndice().then(i => {
      const unis = new Map(i.universidades.map(u => [u.id, u.sigla]));
      setGrupos(i.facultades
        .map(f => ({ id: f.id, titulo: `${unis.get(f.universidad_id) ?? ''} ${f.nombre}`.trim(), planes: i.planes.filter(p => p.facultad_id === f.id).map(p => ({ id: p.id, nombre: p.nombre, anio: p.anio_plan })) }))
        .filter(g => g.planes.length));
    }, () => setGrupos([]));
  }, []);
  return grupos;
}
