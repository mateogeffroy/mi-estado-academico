'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import MateriaDetalle from '../../../../src/components/materia/MateriaDetalle';

export default function MateriaPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <main className="pantalla pantalla-angosta">
      <Link href="/plan" className="ui-link">‹ Plan de estudios</Link>
      <MateriaDetalle id={id} variante="pagina" />
    </main>
  );
}
