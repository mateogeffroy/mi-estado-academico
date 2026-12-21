'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ICONOS } from '../../src/components/shell/navegacion';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora, useCursada } from '../../src/context/useCursada';
import { agendaDelDia, fechaISO, parseFechaLocal } from '../../src/domain/services/agenda';
import { proximosExamenes } from '../../src/domain/services/examenes';
import { getInhabiles } from '../../src/lib/data/calendario';
import { NOMBRES_CARRERAS } from '../../src/lib/data/registry';
import { estadosVisibles } from '../../src/domain/entities/Progreso';
import Select from '../../src/components/ui/Select';
import HoyTimeline from '../../src/components/inicio/HoyTimeline';
import CuentaRegresiva from '../../src/components/inicio/CuentaRegresiva';
import SemanaTira from '../../src/components/inicio/SemanaTira';
import BarraCarrera from '../../src/components/inicio/BarraCarrera';
import Reloj from '../../src/components/inicio/Reloj';
import MateriasCursando from '../../src/components/inicio/MateriasCursando';
import { IconoReloj, IconoSiguiente } from '../../src/components/ui/IconoCerrar';

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default function Inicio() {
  const { careerData, materias, detalles, todasLasCarreras, careerId, setCarreraActiva } = usePlan();
  const ahora = useAhora();
  const { cursando, horario, eventos, nombreDe } = useCursada();
  const hoyISO = fechaISO(ahora);
  const [elegido, setElegido] = useState<string | null>(null);
  const dia = elegido ?? hoyISO;
  // Sin riesgo de hidratación: LayoutClient no renderiza esta pantalla en el servidor (muestra la carga).
  const [exacta, setExacta] = useState(() => typeof window !== 'undefined' && localStorage.getItem('cuenta_exacta') === '1');
  const cambiarExacta = () => { localStorage.setItem('cuenta_exacta', exacta ? '0' : '1'); setExacta(!exacta); };

  // Para un día de la semana que no es hoy, la agenda se calcula a una hora
  // que deja todo "pasado" (días anteriores) o "próximo" (días siguientes).
  const momento = dia === hoyISO ? ahora : dia < hoyISO ? new Date(parseFechaLocal(dia).setHours(23, 59)) : parseFechaLocal(dia);
  const items = agendaDelDia(momento, horario, eventos, nombreDe);
  const inhabil = getInhabiles(careerId).find(d => d.fecha === dia) ?? null;
  const examenes = proximosExamenes(eventos, nombreDe, ahora);

  const clasesHoy = agendaDelDia(ahora, horario, [], nombreDe).length;
  const examenesSemana = examenes.filter(e => e.dias <= 7).length;
  const fechaLarga = parseFechaLocal(dia).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

  const resumen = [
    clasesHoy ? plural(clasesHoy, 'clase hoy', 'clases hoy') : 'Hoy no cursás',
    examenesSemana ? plural(examenesSemana, 'evento esta semana', 'eventos esta semana') : null,
  ].filter(Boolean).join(' · ');

  const proximaClase = () => {
    for (let i = 1; i <= 7; i++) {
      const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
      const [primera] = agendaDelDia(d, horario, [], nombreDe);
      if (primera) return `${d.toLocaleDateString('es-AR', { weekday: 'long' })} ${primera.inicio} · ${primera.titulo}`;
    }
    return null;
  };

  const vacioDia = cursando.length === 0 ? (
    <>
      <p>Todavía no marcaste materias como “cursando”.</p>
      <Link href="/cuatrimestre" className="boton secundario">{ICONOS.cuatrimestre} Armá tu cuatrimestre</Link>
    </>
  ) : dia === hoyISO ? (
    <>
      <p>Hoy no tenés clases ni entregas.</p>
      {proximaClase() && <p className="vacio-sub">Próxima: <span className="num">{proximaClase()}</span></p>}
    </>
  ) : (
    <p>Sin clases ni eventos ese día.</p>
  );

  return (
    <main className="pantalla inicio">
      <div className="inicio-arriba">
        <section className="panel inicio-dia" aria-labelledby="t-dia">
          <header className="inicio-dia-cabecera">
            <div>
              <h1 id="t-dia" className="inicio-fecha">{fechaLarga}{dia === hoyISO && <> - <Reloj /></>}</h1>
              <p className="pantalla-sub">{dia === hoyISO ? resumen : <button type="button" className="ui-link" onClick={() => setElegido(null)}>Volver a hoy</button>}</p>
            </div>
            {todasLasCarreras?.length > 1 && (
              <Select
                ariaLabel="Carrera activa"
                className="selector-carrera"
                value={careerId}
                onChange={setCarreraActiva}
                options={todasLasCarreras.map(id => ({ value: id, label: NOMBRES_CARRERAS[id] || id }))}
              />
            )}
          </header>
          <SemanaTira hoy={ahora} elegido={dia} horario={horario} eventos={eventos} onElegir={iso => setElegido(iso === hoyISO ? null : iso)} />
          <div className="inicio-dia-lista">
            <HoyTimeline items={items} inhabil={inhabil} vacio={vacioDia} />
          </div>
        </section>

        <div className="inicio-lateral">
          <section className="panel" aria-labelledby="t-cuenta">
            <div className="panel-cabecera">
              <h2 id="t-cuenta" className="etiqueta panel-titulo"><Link href="/eventos" className="panel-titulo-link">Eventos <IconoSiguiente size={12} /></Link></h2>
              {examenes.length > 0 && (
                <button type="button" className="ui-link panel-accion cuenta-exacta" aria-pressed={exacta} onClick={cambiarExacta}>
                  <IconoReloj size={14} />Cuenta regresiva
                </button>
              )}
            </div>
            <div className="inicio-scroll">
              <CuentaRegresiva examenes={examenes} exacta={exacta} />
            </div>
            {examenes.length > 3 && <Link href="/eventos" className="panel-pie">Ver todos <IconoSiguiente size={15} /></Link>}
          </section>

          <section className="panel" aria-labelledby="t-materias">
            <div className="panel-cabecera">
              <h2 id="t-materias" className="etiqueta panel-titulo"><Link href="/cuatrimestre" className="panel-titulo-link">Materias <IconoSiguiente size={12} /></Link></h2>
              {cursando.length > 0 && <span className="panel-accion md-tenue num">{cursando.length}</span>}
            </div>
            <div className="inicio-scroll">
              <MateriasCursando cursando={cursando} horario={horario} />
            </div>
          </section>
        </div>
      </div>

      <section className="panel inicio-carrera">
        <BarraCarrera career={careerData} estados={estadosVisibles(materias, detalles)} />
      </section>
    </main>
  );
}
