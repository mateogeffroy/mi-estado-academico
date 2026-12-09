'use client';

import Link from 'next/link';
import { ExamenProximo } from '../../domain/services/examenes';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';

export function textoDias(dias: number): { numero: string; unidad: string } {
  if (dias === 0) return { numero: 'Hoy', unidad: '' };
  if (dias === 1) return { numero: '1', unidad: 'día' };
  return { numero: String(dias), unidad: 'días' };
}

interface CuentaRegresivaProps {
  examenes: ExamenProximo[];
  limite?: number;
}

export default function CuentaRegresiva({ examenes, limite = 4 }: CuentaRegresivaProps) {
  if (examenes.length === 0) {
    return (
      <div className="vacio">
        <p>No tenés exámenes cargados.</p>
        <Link href="/examenes" className="ui-link">Agregar un examen</Link>
      </div>
    );
  }

  return (
    <ul className="cuenta">
      {examenes.slice(0, limite).map(({ evento, materia, dias }) => {
        const t = textoDias(dias);
        return (
          <li key={evento.id}>
            <Link href={`/materia/${evento.materiaId}`} className="cuenta-item">
              <span className="cuenta-texto">
                <span className="cuenta-materia">{materia}</span>
                <span className="cuenta-tipo">{ETIQUETA_TIPO[evento.tipo]}{evento.nombre ? ` · ${evento.nombre}` : ''}</span>
              </span>
              <span className={`cuenta-dias num${dias <= 3 ? ' urgente' : ''}`}>
                {t.numero}{t.unidad && <small>{t.unidad}</small>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
