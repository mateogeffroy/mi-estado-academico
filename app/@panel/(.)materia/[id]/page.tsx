'use client';

import { useParams } from 'next/navigation';
import PanelLateral from '../../../../src/components/materia/PanelLateral';
import MateriaDetalle from '../../../../src/components/materia/MateriaDetalle';

export default function PanelMateria() {
  const { id } = useParams<{ id: string }>();
  return (
    <PanelLateral ariaLabel="Detalle de la materia">
      <MateriaDetalle id={id} variante="panel" />
    </PanelLateral>
  );
}
