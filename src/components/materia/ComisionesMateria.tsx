'use client';

import { ReactNode } from 'react';
import { Comision } from '../../domain/entities/Materia';
import { cuatriDelDia } from '../../domain/services/agenda';

const DURACION_CORTA: Record<string, string> = { '1': '1C', '2': '2C', A: 'Anual', C: '1C y 2C' };

export const diasDe = (c: Comision) =>
  c.dias.map(d => `${d.nombre.slice(0, 3)} ${d.inicio}–${d.fin}${cuatriDelDia(d.nombre) ? ` (${cuatriDelDia(d.nombre)}C)` : ''}`).join(', ');

// Segunda columna de la ficha de una materia: sus comisiones con días y
// horarios. Con onElegir se pueden elegir (Cuatrimestre); sin él, solo se leen (Plan).
export default function ComisionesMateria({ comisiones, elegida, onElegir, aviso }: {
  comisiones: Comision[];
  elegida?: string | null;
  onElegir?: (id: string) => void;
  aviso?: (c: Comision) => ReactNode;
}) {
  return (
    <ul className="cuatri-comisiones" role={onElegir ? 'radiogroup' : undefined} aria-label="Comisiones">
      {comisiones.map(c => {
        const contenido = (
          <>
            <span className="cuatri-comision-cab">
              <strong>{c.id}</strong>
              <span className="md-tenue">{DURACION_CORTA[c.duration ?? 'A'] ?? 'Anual'}</span>
              {aviso?.(c)}
              {!onElegir && c.id === elegida && <span className="cuatri-entra">tu comisión</span>}
            </span>
            <span className="num md-tenue">{diasDe(c)}</span>
          </>
        );
        return (
          <li key={c.id}>
            {onElegir
              ? <button type="button" role="radio" aria-checked={c.id === elegida} className={`cuatri-comision${c.id === elegida ? ' elegida' : ''}`} onClick={() => onElegir(c.id)}>{contenido}</button>
              : <div className={`cuatri-comision fija${c.id === elegida ? ' elegida' : ''}`}>{contenido}</div>}
          </li>
        );
      })}
    </ul>
  );
}
