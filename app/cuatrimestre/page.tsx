'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora } from '../../src/context/useCursada';
import { anioDelCuatri, cuatriParaArmar } from '../../src/lib/data/calendario';
import { construirHorarioSemanal, cuatriDelDia, DIAS, nombreLimpio } from '../../src/domain/services/agenda';
import { Borrador, conflictos } from '../../src/domain/services/cuatrimestre';
import { Materia } from '../../src/domain/entities/Materia';
import { detalleVacio } from '../../src/domain/entities/Progreso';
import Select from '../../src/components/ui/Select';
import HorarioSemanal from '../../src/components/HorarioSemanal';
import ConfirmModal from '../../src/components/ConfirmModal';
import DuracionTag from '../../src/components/ui/DuracionTag';
import { carreraDeComision, carreraPropia } from '../../src/domain/services/comisiones';
import { HorasNivel, horasElectivas, horasSemanales } from '../../src/domain/services/electivas';
import { simularDestrabe } from '../../src/domain/services/simularDestrabe';
import { dictado, simularCarrera, titulos } from '../../src/domain/services/simularCarrera';
import PanelLateral from '../../src/components/materia/PanelLateral';

const KEY = 'borradorCuatrimestre';
type Cuatri = '1' | '2';

// Una comisión anual queda elegida para los dos cuatrimestres (el horario la muestra en ambos).
const DURACION_CORTA: Record<string, string> = { '1': '1C', '2': '2C', A: 'Anual', C: '1C y 2C' };

const compatible = (duration: string | undefined, cuatri: Cuatri) => !duration || duration === 'A' || duration === 'C' || duration === cuatri;

export default function Cuatrimestre() {
  const { careerData, careerId, materias, detalles, cambiarEstadoMateria, actualizarDetalleMateria } = usePlan();
  const propia = carreraPropia(careerId);
  const ahora = useAhora();
  // null = el alumno todavía no tocó nada: el borrador se deriva de lo que ya
  // cursa. Lo guardado en el navegador (si hay) gana.
  const [guardado, setGuardado] = useState<Borrador | null>(() => {
    if (typeof window === 'undefined') return null;
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  });
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);
  // Wizard: primero se elige (paso 1) y después se previsualiza la semana (paso 2);
  // desde el paso 2 el formulario se reabre en un panel para ajustar.
  const [paso, setPaso] = useState<'elegir' | 'ver'>('elegir');
  const [ajustando, setAjustando] = useState(false);

  const candidatas = careerData.ALL.filter(
    m => !m.isElectivePlaceholder && ['available', 'cursando', 'cursada'].includes(materias[m.id])
  );
  // Cursadas sin final: se pueden recursar (p. ej. para promocionar). Siguen
  // 'cursada' para no romper correlatividades; se marcan con recursando.
  const recursando = (id: string) => materias[id] === 'cursada' && !!detalles[id]?.recursando;
  const paraRecursar = candidatas.filter(m => materias[m.id] === 'cursada');

  const borrador: Borrador = guardado ?? {
    cuatri: cuatriParaArmar(),
    elecciones: Object.fromEntries(
      careerData.ALL.filter(m => !m.isElectivePlaceholder && (materias[m.id] === 'cursando' || recursando(m.id))).map(m => [m.id, detalles[m.id]?.comision ?? null])
    ),
  };

  const actualizar = (b: Borrador) => {
    setGuardado(b);
    setListo(false);
    localStorage.setItem(KEY, JSON.stringify(b));
  };

  const alternar = (m: Materia) => {
    const resto = Object.fromEntries(Object.entries(borrador.elecciones).filter(([id]) => id !== m.id));
    actualizar({ ...borrador, elecciones: m.id in borrador.elecciones ? resto : { ...resto, [m.id]: detalles[m.id]?.comision ?? null } });
  };

  // Comisiones que se dictan en el cuatrimestre elegido: las de tu carrera primero.
  const comisionesDe = (m: Materia) => {
    const todas = (m.comisiones ?? []).filter(c => compatible(c.duration, borrador.cuatri));
    return [...todas.filter(c => carreraDeComision(c.id) === propia), ...todas.filter(c => carreraDeComision(c.id) !== propia)];
  };
  // Tiene comisiones cargadas pero ninguna este cuatrimestre: no se dicta (sin
  // comisiones del todo, la oferta no está cargada y se carga el horario a mano).
  const noSeDicta = (m: Materia) => !!m.comisiones?.length && comisionesDe(m).length === 0;

  // Agrupadas por nivel; las electivas toman el nivel de ELECTIVAS. Las que
  // no se dictan este cuatrimestre van aparte, sin casilla.
  const nivelElectiva = new Map(Object.entries(careerData.ELECTIVAS ?? {}).flatMap(([n, ms]) => ms.map(m => [m.id, Number(n)] as const)));
  const porNivel = new Map<number, { obligatorias: Materia[]; electivas: Materia[] }>();
  const noDisponibles = candidatas.filter(m => noSeDicta(m) && !(m.id in borrador.elecciones));
  for (const m of candidatas.filter(m => materias[m.id] !== 'cursada' && !noDisponibles.includes(m))) {
    const nivel = nivelElectiva.get(m.id) ?? m.level ?? 0;
    const g = porNivel.get(nivel) ?? { obligatorias: [], electivas: [] };
    (nivelElectiva.has(m.id) ? g.electivas : g.obligatorias).push(m);
    porNivel.set(nivel, g);
  }
  const grupos = [...porNivel].sort(([a], [b]) => a - b);
  // Las electivas de un nivel arrancan desplegadas mientras falten horas en
  // ese nivel (o si ya elegiste alguna); el alumno las puede plegar/desplegar.
  const [abiertas, setAbiertas] = useState<Record<number, boolean>>({});
  const bloqueCompleto = (nivel: number) =>
    careerData.ALL.some(m => m.isElectivePlaceholder && m.level === nivel && materias[m.id] === 'aprobada');
  const abierto = (nivel: number) =>
    abiertas[nivel] ?? (!bloqueCompleto(nivel) || (porNivel.get(nivel)?.electivas.some(m => m.id in borrador.elecciones) ?? false));

  const fila = (m: Materia) => {
    const incluida = m.id in borrador.elecciones;
    const comisiones = comisionesDe(m);
    const bloqueada = noSeDicta(m) && !incluida;
    return (
      <li key={m.id} className={`cuatri-materia${incluida ? ' incluida' : ''}${bloqueada ? ' no-disponible' : ''}`}>
        <button type="button" role="checkbox" aria-checked={incluida} disabled={bloqueada} className="cuatri-check" onClick={() => alternar(m)}>
          <span className="cuatri-caja" aria-hidden="true">{incluida ? '✓' : ''}</span>
          {m.num && <span className="cuatri-num num">{m.num}</span>}
          <span className="cuatri-nombre">{nombreLimpio(m.name)}</span>
          <span className="cuatri-datos">
            {horasSemanales(m.hours) && <span className="num md-tenue">{horasSemanales(m.hours)} hs</span>}
            <DuracionTag duration={dictado(m)} />
            {materias[m.id] === 'cursando' && <span className="cuatri-estado">en curso ahora</span>}
            {recursando(m.id) && <span className="cuatri-estado">recursando ahora</span>}
          </span>
        </button>
        {incluida && (
          m.comisiones?.length ? (
            comisiones.length ? (
              <Select
                ariaLabel={`Comisión de ${nombreLimpio(m.name)}`}
                placeholder="Elegí comisión"
                value={borrador.elecciones[m.id]}
                onChange={c => actualizar({ ...borrador, elecciones: { ...borrador.elecciones, [m.id]: c } })}
                options={comisiones.map(c => ({ value: c.id, label: `${c.id} · ${DURACION_CORTA[c.duration ?? 'A'] ?? 'Anual'} · ${c.dias.map(d => `${d.nombre.slice(0, 3)} ${d.inicio}${cuatriDelDia(d.nombre) ? ` (${cuatriDelDia(d.nombre)}C)` : ''}`).join(', ')}` }))}
              />
            ) : <span className="vacio-sub">No se dicta en el {borrador.cuatri}º cuatrimestre: destildala o cambiá de cuatrimestre.</span>
          ) : (
            <Link href={`/materia/${m.id}`} className="ui-link cuatri-cargar">
              {detalles[m.id]?.horariosCustom?.length ? 'Editar horario' : 'Cargar horario'}
            </Link>
          )
        )}
      </li>
    );
  };

  const elegidas = careerData.ALL.filter(m => m.id in borrador.elecciones);
  const ids = new Set(elegidas.map(m => m.id));

  // Resumen: carga semanal, cuándo te recibís de cada título, qué destraba y electivas.
  // Se simula desde el cuatrimestre que se arma (en el receso, el del año que viene),
  // cursando por cuatrimestre la misma cantidad de materias que el borrador.
  const inicio = { anio: anioDelCuatri(borrador.cuatri, ahora), cuatri: Number(borrador.cuatri) as 1 | 2 };
  const sim = useMemo(
    () => simularCarrera(careerData, materias, Object.keys(borrador.elecciones), inicio, Math.max(Object.keys(borrador.elecciones).length, 1)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [careerData, materias, borrador.elecciones, inicio.anio, inicio.cuatri]
  );
  const porTitulo = titulos(careerData, materias, sim);
  const destrabadas = simularDestrabe(materias, Object.fromEntries(elegidas.map(m => [m.id, 'aprobada' as const])), careerData);
  const electivas = horasElectivas(careerData, materias, ids);
  const horasDe = new Map(electivas.map(h => [h.nivel, h]));
  const detallesSimulados = useMemo(() => {
    const d = { ...detalles };
    for (const [id, comision] of Object.entries(borrador.elecciones)) {
      d[id] = Object.assign(detalleVacio(), detalles[id], { comision });
    }
    return d;
  }, [detalles, borrador.elecciones]);
  const horario = construirHorarioSemanal(elegidas, detallesSimulados, borrador.cuatri);
  const pares = conflictos(DIAS.flatMap(d => horario[d]));
  const enConflicto = new Set(pares.flat().map(b => b.id));
  const sinComision = elegidas.filter(m => m.comisiones?.length && !borrador.elecciones[m.id]);

  const confirmar = async () => {
    setConfirmando(false);
    setGuardando(true);
    for (const m of elegidas) {
      const comision = borrador.elecciones[m.id];
      if (materias[m.id] === 'cursada') {
        // Recursar: no se toca el estado (rompería correlativas), solo la marca.
        if (!recursando(m.id) || comision !== detalles[m.id]?.comision) await actualizarDetalleMateria(m.id, { ...detallesSimulados[m.id], comision, recursando: true });
        continue;
      }
      if (materias[m.id] !== 'cursando') await cambiarEstadoMateria(m.id, 'set_cursando');
      if (comision && comision !== detalles[m.id]?.comision) await actualizarDetalleMateria(m.id, { ...detallesSimulados[m.id], comision });
    }
    localStorage.removeItem(KEY);
    setGuardado(null);
    setGuardando(false);
    setListo(true);
  };

  const fecha = (c: { anio: number; cuatri: 1 | 2 }) => <><span className="num">{c.cuatri}</span>º cuatrimestre de <span className="num">{c.anio}</span></>;
  // Lo que de verdad queda en la semana: materias con bloques y sus horas.
  const bloquesSemana = DIAS.flatMap(d => horario[d]);
  const conHorario = new Set(bloquesSemana.map(b => b.materiaId)).size;
  const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  const horasSemana = Math.round(bloquesSemana.reduce((n, b) => n + aMin(b.fin) - aMin(b.inicio), 0) / 6) / 10;
  const cuenta = (
    <span className="num">
      {elegidas.length} {elegidas.length === 1 ? 'elegida' : 'elegidas'} · {conHorario} con horario{horasSemana > 0 && ` · ${horasSemana.toLocaleString('es-AR')} hs/sem`}
      {pares.length > 0 && <span className="cuatri-choques"> · {pares.length} {pares.length === 1 ? 'choque' : 'choques'}</span>}
    </span>
  );

  // Horas electivas de un nivel: verde aprobadas, amarillo en curso, celeste en el borrador.
  const barraHoras = (h: HorasNivel) => {
    const pct = (n: number) => `${Math.min(n / h.objetivo, 1) * 100}%`;
    return (
      <span className="cuatri-horas">
        <span className="cuatri-barra" aria-hidden="true">
          <span className="b-aprobada" style={{ width: pct(h.aprobadas) }} />
          <span className="b-curso" style={{ width: pct(h.enCurso) }} />
          <span className="b-borrador" style={{ width: pct(h.borrador) }} />
        </span>
        <span className="num">{h.aprobadas}/{h.objetivo} hs{(h.enCurso > 0 || h.borrador > 0) && <span className="md-tenue">{h.enCurso > 0 && ` +${h.enCurso} en curso`}{h.borrador > 0 && ` +${h.borrador} en el borrador`}</span>}</span>
      </span>
    );
  };

  const formulario = candidatas.length === 0 ? (
    <div className="vacio"><p>No hay materias disponibles: revisá tu plan.</p><Link href="/plan" className="boton secundario">Ir al plan</Link></div>
  ) : (
    <div className="cuatri-form">
      {grupos.map(([nivel, { obligatorias, electivas }]) => (
        <section key={nivel} className="cuatri-bloque" aria-label={nivel ? `${nivel}° nivel` : 'Ingreso'}>
          <h2 className="cuatri-bloque-titulo">{nivel ? `${nivel}° nivel` : 'Ingreso'}</h2>
          {obligatorias.length > 0 && <ul>{obligatorias.map(fila)}</ul>}
          {electivas.length > 0 && (
            <div className={`cuatri-electivas-caja${abierto(nivel) ? ' abierta' : ''}`}>
              <button type="button" className="cuatri-electivas-cab" aria-expanded={abierto(nivel)} onClick={() => setAbiertas(a => ({ ...a, [nivel]: !abierto(nivel) }))}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                <span className="cuatri-electivas-titulo">Electivas</span>
                {bloqueCompleto(nivel) && <span className="cuatri-completas">completas</span>}
                {horasDe.has(nivel) && barraHoras(horasDe.get(nivel)!)}
              </button>
              {abierto(nivel) && <ul>{electivas.map(fila)}</ul>}
            </div>
          )}
        </section>
      ))}
      {noDisponibles.length > 0 && (
        <details className="cuatri-bloque cuatri-no-disponibles">
          <summary className="cuatri-bloque-titulo">No se dictan en el {borrador.cuatri}º cuatrimestre ({noDisponibles.length})</summary>
          <ul>{noDisponibles.map(m => (
            <li key={m.id} className="cuatri-materia no-disponible">
              <span className="cuatri-check">
                {m.num && <span className="cuatri-num num">{m.num}</span>}
                <span className="cuatri-nombre">{nombreLimpio(m.name)}</span>
                <span className="cuatri-datos"><DuracionTag duration={dictado(m)} /></span>
              </span>
            </li>
          ))}</ul>
        </details>
      )}
      {paraRecursar.length > 0 && (
        <section className="cuatri-bloque" aria-label="Para recursar">
          <h2 className="cuatri-bloque-titulo">Para recursar</h2>
          <p className="cuatri-ayuda">Cursadas sin final. Siguen contando como cursadas para las correlativas.</p>
          <ul>{paraRecursar.map(fila)}</ul>
        </section>
      )}
    </div>
  );

  const selectorCuatri = (
    <Select<Cuatri>
      ariaLabel="Cuatrimestre a armar"
      value={borrador.cuatri}
      onChange={cuatri => actualizar({ ...borrador, cuatri })}
      options={(['1', '2'] as const).map(c => ({ value: c, label: `${c}º cuatrimestre ${anioDelCuatri(c, ahora)}` }))}
    />
  );

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mi <span>cuatrimestre</span></h1>
          <p className="pantalla-sub">
            {paso === 'elegir' ? 'Paso 1 de 2 · Elegí qué cursar y en qué comisión.' : 'Paso 2 de 2 · Así queda tu semana. Es un borrador hasta que lo confirmes.'}
          </p>
        </div>
        <div className="horario-controles">
          {selectorCuatri}
          {paso === 'ver' && (
            <button type="button" className="boton secundario" onClick={() => setAjustando(true)} aria-label="Ajustar materias y comisiones">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
              Ajustar
            </button>
          )}
        </div>
      </header>

      {paso === 'elegir' ? (
        <section className="panel cuatri-paso1">
          {formulario}
          <div className="cuatri-pie">
            <span className="md-tenue">{cuenta}</span>
            <button type="button" className="boton" disabled={!elegidas.length} onClick={() => setPaso('ver')}>Previsualizar</button>
          </div>
        </section>
      ) : (
        <>
          <section className="panel cuatri-vista" aria-labelledby="t-vista">
            <div className="panel-cabecera">
              <h2 id="t-vista" className="etiqueta panel-titulo">Cómo queda tu semana</h2>
              <span className="md-tenue">{cuenta}</span>
            </div>
            <div className="horario-panel">
              <HorarioSemanal horario={horario} conflictos={enConflicto} />
            </div>
            {pares.length > 0 && (
              <ul className="cuatri-conflictos" role="alert">
                {pares.map(([a, b]) => (
                  <li key={`${a.id}-${b.id}`}>
                    <strong>{a.materia}</strong> y <strong>{b.materia}</strong> se pisan el {a.dia.toLowerCase()} (<span className="num">{a.inicio}–{a.fin}</span> / <span className="num">{b.inicio}–{b.fin}</span>)
                  </li>
                ))}
              </ul>
            )}
            {sinComision.length > 0 && <p className="vacio-sub">Falta elegir comisión en: {sinComision.map(m => nombreLimpio(m.name)).join(', ')}.</p>}
          </section>

          <section className="cuatri-resumen" aria-label="Cómo te deja en la carrera">
            {porTitulo.map(t => (
              <div key={t.nombre} className="panel">
                <h3 className="etiqueta">{t.nombre}</h3>
                {t.faltan.length === 0 ? <p>¡Ya lo tenés!</p> : (
                  <>
                    <p>
                      {t.egreso
                        ? <>Cursando <span className="num">{elegidas.length}</span> por cuatrimestre, terminás de cursar en el <strong>{fecha(t.egreso)}</strong>.</>
                        : 'Con las materias cargadas no llegás a completarlo: revisá las electivas disponibles.'}
                    </p>
                    <p className="md-tenue">Te falta: {t.faltan.join(', ')}.</p>
                  </>
                )}
              </div>
            ))}
            <div className="panel">
              <h3 className="etiqueta">Este cuatrimestre</h3>
              {destrabadas.length > 0
                ? <p>Si aprobás todo, destrabás: {destrabadas.slice(0, 6).map(d => nombreLimpio(d.materia.name)).join(', ')}{destrabadas.length > 6 && ` y ${destrabadas.length - 6} más`}.</p>
                : <p className="md-tenue">No destraba materias nuevas.</p>}
              {electivas.length > 0 && (
                <ul className="cuatri-electivas">
                  {electivas.map(h => <li key={h.nivel}><span className="num">{h.nivel}°</span>{barraHoras(h)}</li>)}
                </ul>
              )}
              {electivas.length > 0 && <p className="vacio-sub">Electivas · verde: aprobadas · amarillo: cursando o sin final · celeste: en este borrador.</p>}
            </div>
          </section>

          <div className="cuatri-acciones">
            {listo && <span className="nota-resultado bien">¡Listo! Tu cuatrimestre quedó guardado.</span>}
            <button type="button" className="boton secundario" onClick={() => setPaso('elegir')}>Volver a elegir</button>
            <button type="button" className="boton" disabled={!elegidas.length || guardando} onClick={() => setConfirmando(true)}>
              {guardando ? 'Guardando…' : 'Confirmar cuatrimestre'}
            </button>
          </div>
        </>
      )}

      {ajustando && (
        <PanelLateral ariaLabel="Ajustar materias y comisiones" onCerrar={() => setAjustando(false)}>
          <div className="md">
            <div className="md-cabecera">
              <h2 className="md-titulo">Materias y comisiones</h2>
              <p className="pantalla-sub">{cuenta}</p>
            </div>
            {formulario}
            <div className="md-acciones">
              <button type="button" className="boton" onClick={() => setAjustando(false)}>Listo</button>
            </div>
          </div>
        </PanelLateral>
      )}

      <ConfirmModal
        isOpen={confirmando}
        title="Confirmar cuatrimestre"
        message={`Vas a marcar ${elegidas.length} ${elegidas.length === 1 ? 'materia' : 'materias'} como "cursando" (las cursadas, como recursando) con las comisiones elegidas.${pares.length ? ' Ojo: hay horarios que se superponen.' : ''} Las que destildaste no se modifican.`}
        confirmText="Confirmar"
        onConfirm={confirmar}
        onCancel={() => setConfirmando(false)}
      />
    </main>
  );
}
