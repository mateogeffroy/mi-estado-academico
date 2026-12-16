'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BloqueClase, Dia, DIAS, fechaISO } from '../domain/services/agenda';
import { EventoAcademico } from '../domain/entities/Progreso';
import { ETIQUETA_TIPO } from '../domain/services/eventos';
import { calcularTramos, diaCompleto, escala, pxPorHora } from '../domain/services/franjas';

interface HorarioSemanalProps {
  horario: Record<Dia, BloqueClase[]>;
  lunes?: Date; // semana mostrada; sin ella (un plan a futuro) solo se ven los nombres de los días
  ahora?: Date;
  eventos?: EventoAcademico[];
  conflictos?: Set<string>; // ids de bloques que se superponen
  alto?: number; // px disponibles para la grilla: la escala se ajusta para no scrollear
  // Comisiones posibles de la materia abierta: bloques punteados que se eligen tocándolos.
  opciones?: BloqueClase[];
  onElegirOpcion?: (b: BloqueClase) => void;
}

const aMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export default function HorarioSemanal({ horario, lunes, ahora, eventos = [], conflictos, alto: altoDisponible = 420, opciones = [], onElegirOpcion }: HorarioSemanalProps) {
  const conClase = DIAS.filter((d, i) => i < 5 || horario[d].length > 0 || opciones.some(o => o.dia === d));
  // Las franjas salen de lo elegido más las opciones de la materia abierta.
  const bloques = [...conClase.flatMap(d => horario[d]), ...opciones].map(b => ({ inicio: aMin(b.inicio), fin: aMin(b.fin) }));
  // Solo las franjas con clases; las horas libres todos los días se pliegan.
  // "Todo" muestra el día completo.
  const [todo, setTodo] = useState(false);
  const franjas = calcularTramos(bloques);
  const completo = diaCompleto(bloques);
  const plegable = franjas.length > 1 || franjas[0].inicio !== completo[0].inicio || franjas[0].fin !== completo[0].fin;
  const tramos = todo || !plegable ? completo : franjas;
  const { pos, alto, pliegues } = escala(tramos, pxPorHora(tramos, altoDisponible));
  const horas = tramos.flatMap(t => Array.from({ length: (t.fin - t.inicio) / 60 + 1 }, (_, i) => t.inicio / 60 + i));
  const y = (min: number) => pos(min) ?? 0;
  const hoyISO = ahora ? fechaISO(ahora) : null;
  const minAhora = ahora ? ahora.getHours() * 60 + ahora.getMinutes() : -1;

  return (
    <div className="hs" style={{ '--hs-cols': conClase.length } as React.CSSProperties}>
      {plegable && (
        <div className="hs-vista" role="group" aria-label="Horas que se muestran">
          <button type="button" aria-pressed={!todo} onClick={() => setTodo(false)}>Mis franjas</button>
          <button type="button" aria-pressed={todo} onClick={() => setTodo(true)}>Todo el día</button>
        </div>
      )}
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
          {horas.map((h, i) => (
            <span key={`${h}-${i}`} className="num" style={{ top: y(h * 60) }}>{String(h).padStart(2, '0')}:00</span>
          ))}
        </div>
        {pliegues.map(p => (
          <button key={p.top} type="button" className="hs-pliegue" style={{ top: p.top }} onClick={() => setTodo(true)}>
            <span className="num">{String(p.desde / 60).padStart(2, '0')}:00 a {String(p.hasta / 60).padStart(2, '0')}:00</span> libre
          </button>
        ))}
        {conClase.map(d => {
          const fecha = lunes && new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + DIAS.indexOf(d));
          const esHoy = !!fecha && fechaISO(fecha) === hoyISO;
          return (
            <div key={d} className={`hs-col${esHoy ? ' hoy' : ''}`}>
              {horas.map((h, i) => <span key={`${h}-${i}`} className="hs-linea" style={{ top: y(h * 60) }} />)}
              {horario[d].map(b => {
                const enCurso = esHoy && minAhora >= aMin(b.inicio) && minAhora < aMin(b.fin);
                return (
                  <Link
                    key={b.id}
                    href={`/materia/${b.materiaId}`}
                    className={`hs-bloque c-${b.cuatrimestre}${enCurso ? ' ahora' : ''}${conflictos?.has(b.id) ? ' conflicto' : ''}`}
                    style={{ top: y(aMin(b.inicio)), height: y(aMin(b.fin)) - y(aMin(b.inicio)) - 2 }}
                  >
                    <span className="hs-bloque-nombre">{conflictos?.has(b.id) && <span className="hs-choque-icono" aria-label="Se pisa con otra materia">!</span>}{b.materia}</span>
                    <span className="hs-bloque-hora num">{b.inicio}–{b.fin}{b.comision ? ` · ${b.comision}` : ''}</span>
                  </Link>
                );
              })}
              {opciones.filter(o => o.dia === d).map(o => (
                <button
                  key={`op-${o.id}`}
                  type="button"
                  className="hs-bloque hs-opcion"
                  style={{ top: y(aMin(o.inicio)), height: y(aMin(o.fin)) - y(aMin(o.inicio)) - 2 }}
                  onClick={() => onElegirOpcion?.(o)}
                  aria-label={`Elegir comisión ${o.comision} de ${o.materia}, ${o.dia} ${o.inicio} a ${o.fin}`}
                >
                  <span className="hs-bloque-nombre">{o.comision}</span>
                  <span className="hs-bloque-hora num">{o.inicio}–{o.fin}</span>
                </button>
              ))}
              {esHoy && pos(minAhora) !== null && (
                <span className="hs-ahora" style={{ top: pos(minAhora)! }} aria-label="Ahora" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
