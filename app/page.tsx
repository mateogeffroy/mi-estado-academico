'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../src/context/PlanContext';
import { useAhora, useCursada } from '../src/context/useCursada';
import { agendaDelDia, fechaISO, parseFechaLocal } from '../src/domain/services/agenda';
import { proximosExamenes } from '../src/domain/services/examenes';
import { getInhabiles } from '../src/lib/data/calendario';
import { NOMBRES_CARRERAS } from '../src/lib/data/registry';
import Select from '../src/components/ui/Select';
import HoyTimeline from '../src/components/inicio/HoyTimeline';
import CuentaRegresiva from '../src/components/inicio/CuentaRegresiva';
import SemanaTira from '../src/components/inicio/SemanaTira';
import BarraCarrera from '../src/components/inicio/BarraCarrera';
import Reloj from '../src/components/inicio/Reloj';
import { IconoReloj } from '../src/components/ui/IconoCerrar';

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default function Inicio() {
  const { careerData, materias, todasLasCarreras, careerId, setCarreraActiva } = usePlan();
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
    examenesSemana ? plural(examenesSemana, 'examen esta semana', 'exámenes esta semana') : null,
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
      <Link href="/cuatrimestre" className="ui-link">Armá tu cuatrimestre</Link>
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
      <header className="pantalla-cabecera">
        <div>
          <h1 className="inicio-fecha">{fechaLarga}{dia === hoyISO && <> - <Reloj /></>}</h1>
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

      <div className="inicio-grilla">
        <section className="panel" aria-labelledby="t-hoy">
          <h2 id="t-hoy" className="etiqueta panel-titulo">{dia === hoyISO ? 'Hoy' : 'Ese día'}</h2>
          <HoyTimeline items={items} inhabil={inhabil} vacio={vacioDia} />
        </section>

        <section className="panel" aria-labelledby="t-cuenta">
          <div className="panel-cabecera">
            <h2 id="t-cuenta" className="etiqueta panel-titulo">Cuenta regresiva</h2>
            {examenes.length > 0 && (
              <div className="panel-acciones">
                <button type="button" className="ui-icon-btn cuenta-exacta" aria-pressed={exacta} onClick={cambiarExacta}
                  title={exacta ? 'Ver en días' : 'Cuenta exacta (horas, minutos y segundos)'} aria-label="Cuenta exacta">
                  <IconoReloj />
                </button>
                <Link href="/examenes" className="ui-link panel-accion">Ver todos</Link>
              </div>
            )}
          </div>
          <CuentaRegresiva examenes={examenes} exacta={exacta} />
        </section>
      </div>

      <SemanaTira hoy={ahora} elegido={dia} horario={horario} eventos={eventos} onElegir={iso => setElegido(iso === hoyISO ? null : iso)} />

      <section className="panel">
        <BarraCarrera career={careerData} estados={materias} />
      </section>
    </main>
  );
}

