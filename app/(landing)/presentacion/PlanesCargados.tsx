'use client';

import { usePlanesPorFacultad } from '../../../src/lib/catalogo/usePlanesPorFacultad';

export default function PlanesCargados() {
  const grupos = usePlanesPorFacultad();
  if (!grupos) return <p className="lp-planes-nota">Cargando planes…</p>;
  return (
    <div className="lp-planes-grilla">
      {grupos.map(g => (
        <div key={g.id}>
          <h3>{g.titulo}</h3>
          <ul>{g.planes.map(p => <li key={p.id}>{p.nombre} {p.anio && <span>Plan {p.anio}</span>}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}
