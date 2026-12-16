'use client';

import Link from 'next/link';
import { BloqueClase, Dia, DIAS, fechaISO } from '../domain/services/agenda';
import { EventoAcademico } from '../domain/entities/Progreso';
import { ETIQUETA_TIPO } from '../domain/services/eventos';

interface HorarioSemanalProps {
  horario: Record<Dia, BloqueClase[]>;
  lunes?: Date; // semana mostrada; sin ella (un plan a futuro) solo se ven los nombres de los días
  ahora?: Date;
  eventos?: EventoAcademico[];
  conflictos?: Set<string>; // ids de bloques que se superponen
}

const aMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const PX_POR_MIN = 0.9;

export default function HorarioSemanal({ horario, lunes, ahora, eventos = [], conflictos }: HorarioSemanalProps) {
  const conClase = DIAS.filter((d, i) => i < 5 || horario[d].length > 0);
  const bloques = conClase.flatMap(d => horario[d]);
  const desde = Math.min(8 * 60, ...bloques.map(b => Math.floor(aMin(b.inicio) / 60) * 60));
  const hasta = Math.max(24 * 60, ...bloques.map(b => Math.ceil(aMin(b.fin) / 60) * 60));
  const horas = Array.from({ length: (hasta - desde) / 60 + 1 }, (_, i) => desde / 60 + i);
  const alto = (hasta - desde) * PX_POR_MIN;
  const hoyISO = ahora ? fechaISO(ahora) : null;
  const minAhora = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : -1;

  return (
    <div className="hs" style={{ '--hs-cols': conClase.length } as React.CSSProperties}>
      <div className="hs-cabecera">
        <span />
        {conClase.map(d => {
          const fecha = lunes && new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + DIAS.indexOf(d));
          const iso = fecha ? fechaISO(fecha) : null;
          const delDia = iso ? eventos.filter(e => e.fecha === iso) : [];
          return (
            <div key={d} className={`hs-dia${iso && iso === hoyISO ? ' hoy' : ''}`}>
              <span>{d.slice(0, 3)}{fecha && <> <span className="num">{fecha.getDate()}</span></>}</span>
              {delDia.map(e => (
                <Link key={e.id} href={`/materia/${e.materiaId}`} className={`hs-evento ${e.tipo}`}>{ETIQUETA_TIPO[e.tipo]}{e.hora ? ` ${e.hora}` : ''}</Link>
              ))}
            </div>
          );
        })}
      </div>
      <div className="hs-cuerpo" style={{ height: alto }}>
        <div className="hs-horas">
          {horas.map(h => (
            <span key={h} className="num" style={{ top: (h * 60 - desde) * PX_POR_MIN }}>{String(h).padStart(2, '0')}:00</span>
          ))}
        </div>
        {conClase.map(d => {
          const fecha = lunes && new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + DIAS.indexOf(d));
          const esHoy = !!fecha && fechaISO(fecha) === hoyISO;
          return (
            <div key={d} className={`hs-col${esHoy ? ' hoy' : ''}`}>
              {horas.map(h => <span key={h} className="hs-linea" style={{ top: (h * 60 - desde) * PX_POR_MIN }} />)}
              {horario[d].map(b => {
                const enCurso = esHoy && minAhora >= aMin(b.inicio) && minAhora < aMin(b.fin);
                return (
                  <Link
                    key={b.id}
                    href={`/materia/${b.materiaId}`}
                    className={`hs-bloque c-${b.cuatrimestre}${enCurso ? ' ahora' : ''}${conflictos?.has(b.id) ? ' conflicto' : ''}`}
                    style={{ top: (aMin(b.inicio) - desde) * PX_POR_MIN, height: (aMin(b.fin) - aMin(b.inicio)) * PX_POR_MIN - 2 }}
                  >
                    <span className="hs-bloque-nombre">{b.materia}</span>
                    <span className="hs-bloque-hora num">{b.inicio}–{b.fin}{b.comision ? ` · ${b.comision}` : ''}</span>
                  </Link>
                );
              })}
              {esHoy && minAhora >= desde && minAhora <= hasta && (
                <span className="hs-ahora" style={{ top: (minAhora - desde) * PX_POR_MIN }} aria-label="Ahora" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
