'use client';

import { useParams, usePathname } from 'next/navigation';
import PanelLateral from '../../../../../src/components/materia/PanelLateral';
import MateriaDetalle from '../../../../../src/components/materia/MateriaDetalle';

export default function PanelMateria() {
  const { id } = useParams<{ id: string }>();
  // Next conserva el slot al navegar a otra URL sin volver atrás (p. ej.
  // desde el buscador). Un catch-all en @panel lo resolvería, pero hace que
  // las URLs inexistentes respondan 200 en vez de 404.
  if (!usePathname().startsWith('/materia/')) return null;
  return (
    <PanelLateral ariaLabel="Detalle de la materia">
      <MateriaDetalle id={id} variante="panel" />
    </PanelLateral>
  );
}
