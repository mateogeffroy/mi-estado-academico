'use client';

import Link from 'next/link';
import { BloqueClase, Dia, DIAS, nombreLimpio } from '../../domain/services/agenda';
import { usePlan } from '../../context/PlanContext';
import { ICONOS } from '../shell/navegacion';

interface MateriasCursandoProps {
  cursando: { id: string; name: string; level?: number | null }[];
  horario: Record<Dia, BloqueClase[]>;
}

// Las materias en curso con su nivel, comisión y días/horas de este cuatrimestre.
export default function MateriasCursando({ cursando, horario }: MateriasCursandoProps) {
  const { detalles } = usePlan();

  if (cursando.length === 0) {
    return (
      <div className="vacio">
        <p>No estás cursando materias.</p>
        <Link href="/cuatrimestre" className="boton secundario">{ICONOS.cuatrimestre} Armá tu cuatrimestre</Link>
      </div>
    );
  }

  return (
    <ul className="materias-lista">
      {cursando.map(m => {
        const bloques = DIAS.flatMap(d => horario[d].filter(b => b.materiaId === m.id));
        const comision = detalles[m.id]?.comision;
        return (
          <li key={m.id}>
            <Link href={`/materia/${m.id}`} className="materias-item">
              <span className="materias-nombre">{nombreLimpio(m.name)}</span>
              <span className="materias-meta">
                {m.level ? <>Nivel <span className="num">{m.level}</span></> : 'Electiva'}
                {comision && <> · Comisión {comision}</>}
              </span>
              <span className="materias-dias">
                {bloques.length ? bloques.map(b => (
                  <span key={b.id} className="materias-dia"><span>{b.dia.slice(0, 3)}</span> <span className="num">{b.inicio}–{b.fin}</span></span>
                )) : <span className="materias-sin">Sin horario este cuatrimestre</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
