'use client';

import { BloqueClase, Dia, DIAS, fechaISO } from '../../domain/services/agenda';
import { EventoAcademico } from '../../domain/entities/Progreso';
import { esExamen } from '../../domain/services/eventos';

interface SemanaTiraProps {
  hoy: Date;
  elegido: string; // YYYY-MM-DD
  horario: Record<Dia, BloqueClase[]>;
  eventos: EventoAcademico[];
  onElegir: (iso: string) => void;
}

export function diasDeLaSemana(hoy: Date, horario: Record<Dia, BloqueClase[]>): Date[] {
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const cuantos = horario.Domingo.length ? 7 : horario.Sábado.length ? 6 : 5;
  return Array.from({ length: cuantos }, (_, i) => new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i));
}

export default function SemanaTira({ hoy, elegido, horario, eventos, onElegir }: SemanaTiraProps) {
  const hoyISO = fechaISO(hoy);
  return (
    <div className="semana" role="tablist" aria-label="Días de esta semana">
      {diasDeLaSemana(hoy, horario).map((d, i) => {
        const iso = fechaISO(d);
        const clases = horario[DIAS[i]].length;
        const examen = eventos.find(e => e.fecha === iso && esExamen(e.tipo));
        return (
          <button
            key={iso}
            type="button"
            role="tab"
            aria-selected={iso === elegido}
            className={`semana-dia${iso === elegido ? ' elegido' : ''}${iso === hoyISO ? ' hoy' : ''}${iso < hoyISO ? ' pasado' : ''}`}
            onClick={() => onElegir(iso)}
          >
            <span className="semana-nombre">{DIAS[i].slice(0, 3)} <span className="num">{d.getDate()}</span></span>
            <span className={`semana-info${examen ? ' examen' : ''}`}>
              {examen ? examen.nombre || 'Examen' : clases ? <><span className="num">{clases}</span> {clases === 1 ? 'clase' : 'clases'}</> : 'Libre'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
