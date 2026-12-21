'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../../src/context/PlanContext';
import { useAhora } from '../../../src/context/useCursada';
import { anioDelCuatri, cuatriParaArmar } from '../../../src/lib/data/calendario';
import { BloqueClase, construirHorarioSemanal, DIAS, nombreLimpio } from '../../../src/domain/services/agenda';
import { asignarComisiones, Borrador, choquesDe, conflictos, unirPares } from '../../../src/domain/services/cuatrimestre';
import { Comision, Materia } from '../../../src/domain/entities/Materia';
import { detalleVacio } from '../../../src/domain/entities/Progreso';
import Select from '../../../src/components/ui/Select';
import HorarioSemanal from '../../../src/components/HorarioSemanal';
import ConfirmModal from '../../../src/components/ConfirmModal';
import { carreraDeComision, carreraPropia } from '../../../src/domain/services/comisiones';
import { HorasNivel, horasElectivas } from '../../../src/domain/services/electivas';
import { simularDestrabe } from '../../../src/domain/services/simularDestrabe';
import { simularCarrera, titulos } from '../../../src/domain/services/simularCarrera';
import PanelLateral from '../../../src/components/materia/PanelLateral';
import MateriaDetailModal from '../../../src/components/MateriaDetailModal';
import ComisionesMateria, { diasDe } from '../../../src/components/materia/ComisionesMateria';
import PlanAnios from '../../../src/components/plan/PlanAnios';
import { horasPorCursar, umbralPlanHoras } from '../../../src/domain/services/planHoras';

const KEY = 'borradorCuatrimestre';
type Cuatri = '1' | '2';

const compatible = (duration: string | undefined, cuatri: Cuatri) => !duration || duration === 'A' || duration === 'C' || duration === cuatri;
const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

// Una sola pantalla: materias (tarjetas como en el Plan) a la izquierda, la semana a la
// derecha (se actualiza con cada clic) y una barra fija abajo con el resumen.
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
  // Materia con la ficha abierta (modal con sus comisiones al costado).
  const [abierta, setAbierta] = useState<string | null>(null);
  const [verResumen, setVerResumen] = useState(false);
  const [vistaMovil, setVistaMovil] = useState<'materias' | 'semana'>('materias');

  const candidatas = careerData.ALL.filter(
    m => !m.isElectivePlaceholder && ['available', 'cursando', 'cursada'].includes(materias[m.id])
  );
  // Cursadas sin final: se pueden recursar (p. ej. para promocionar). Siguen
  // 'cursada' para no romper correlatividades; se marcan con recursando.
  const recursando = (id: string) => materias[id] === 'cursada' && !!detalles[id]?.recursando;

  const borrador: Borrador = guardado ?? {
    cuatri: cuatriParaArmar(),
    elecciones: Object.fromEntries(
      careerData.ALL.filter(m => !m.isElectivePlaceholder && (materias[m.id] === 'cursando' || recursando(m.id))).map(m => [m.id, detalles[m.id]?.comision ?? null])
    ),
  };
  const otroCuatri: Cuatri = borrador.cuatri === '1' ? '2' : '1';

  const actualizar = (b: Borrador) => {
    setGuardado(b);
    setListo(false);
    localStorage.setItem(KEY, JSON.stringify(b));
  };
  const sinMateria = (id: string) => Object.fromEntries(Object.entries(borrador.elecciones).filter(([k]) => k !== id));
  // Al agregar una materia se le elige la comisión que no se pisa con lo ya elegido
  // (si ya tenía una guardada, esa). Se puede cambiar después en la ficha.
  const alternar = (m: Materia) => {
    if (m.id in borrador.elecciones) return actualizar({ ...borrador, elecciones: sinMateria(m.id) });
    const fijas = Object.fromEntries(Object.entries(borrador.elecciones).filter((e): e is [string, string] => !!e[1]));
    const enBorrador = careerData.ALL.filter(x => x.id in borrador.elecciones);
    const sugerida = detalles[m.id]?.comision ?? asignarComisiones([...enBorrador, m], borrador.cuatri, fijas, propia).elecciones[m.id] ?? null;
    actualizar({ ...borrador, elecciones: { ...borrador.elecciones, [m.id]: sugerida } });
  };
  const elegirComision = (materiaId: string, comision: string) =>
    actualizar({ ...borrador, elecciones: { ...borrador.elecciones, [materiaId]: comision } });

  // Comisiones que se dictan en el cuatrimestre elegido: las de tu carrera primero.
  const comisionesDe = (m: Materia) => {
    const todas = (m.comisiones ?? []).filter(c => compatible(c.duration, borrador.cuatri));
    return [...todas.filter(c => carreraDeComision(c.id) === propia), ...todas.filter(c => carreraDeComision(c.id) !== propia)];
  };
  // Tiene comisiones cargadas pero ninguna este cuatrimestre: no se dicta (sin
  // comisiones del todo, la oferta no está cargada y se carga el horario a mano).
  const noSeDicta = (m: Materia) => !!m.comisiones?.length && comisionesDe(m).length === 0;

  const elegidas = careerData.ALL.filter(m => m.id in borrador.elecciones);
  const ids = new Set(elegidas.map(m => m.id));
  const detallesSimulados = useMemo(() => {
    const d = { ...detalles };
    for (const [id, comision] of Object.entries(borrador.elecciones)) {
      d[id] = Object.assign(detalleVacio(), detalles[id], { comision });
    }
    return d;
  }, [detalles, borrador.elecciones]);

  const horario = construirHorarioSemanal(elegidas, detallesSimulados, borrador.cuatri);
  const horarioOtro = construirHorarioSemanal(elegidas, detallesSimulados, otroCuatri);
  const bloquesSemana = DIAS.flatMap(d => horario[d]);
  const bloquesOtro = DIAS.flatMap(d => horarioOtro[d]);
  // Choques del cuatrimestre que se mira y, para las anuales, también del otro.
  const pares = unirPares(conflictos(bloquesSemana), conflictos(bloquesOtro).filter(([a, b]) => a.cuatrimestre === 'A' || b.cuatrimestre === 'A'));
  const enConflicto = new Set(pares.flat().map(b => b.id));
  // Con choques, ¿hay otra combinación de comisiones que los saque (o los baje)?
  const reacomodo = useMemo(() => {
    if (!pares.length) return null;
    const a = asignarComisiones(elegidas, borrador.cuatri, {}, propia);
    return a.choques < pares.length ? a : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pares.length, borrador.elecciones, borrador.cuatri]);
  const sinComision = elegidas.filter(m => m.comisiones?.length && !borrador.elecciones[m.id]);
  const conHorario = new Set(bloquesSemana.map(b => b.materiaId)).size;
  const horasSemana = Math.round(bloquesSemana.reduce((n, b) => n + aMin(b.fin) - aMin(b.inicio), 0) / 6) / 10;

  // Bloques de una comisión candidata, en este cuatrimestre y (si es anual) en el otro.
  const bloquesDe = (m: Materia, c: Comision, cuatri: Cuatri): BloqueClase[] => {
    const h = construirHorarioSemanal([m], { [m.id]: { ...detalleVacio(), comision: c.id } }, cuatri);
    return DIAS.flatMap(d => h[d]);
  };
  const choquesDeComision = (m: Materia, c: Comision) => [
    ...choquesDe(bloquesDe(m, c, borrador.cuatri), bloquesSemana),
    ...((c.duration ?? 'A') === 'A' ? choquesDe(bloquesDe(m, c, otroCuatri), bloquesOtro).map(x => ({ ...x, otro: true })) : []),
  ];
  const materiaAbierta = abierta ? careerData.ALL.find(m => m.id === abierta) : undefined;

  // Resumen: cuándo terminás cada título, qué destraba y electivas. Se simula
  // desde el cuatrimestre que se arma (en el receso, el del año que viene),
  // cursando por cuatrimestre la misma cantidad de materias que el borrador.
  const inicio = { anio: anioDelCuatri(borrador.cuatri, ahora), cuatri: Number(borrador.cuatri) as 1 | 2 };
  const sim = useMemo(
    () => simularCarrera(careerData, materias, Object.keys(borrador.elecciones), inicio, Math.max(Object.keys(borrador.elecciones).length, 1), {
      comisiones: Object.fromEntries(Object.entries(borrador.elecciones).filter((e): e is [string, string] => !!e[1])),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [careerData, materias, borrador.elecciones, inicio.anio, inicio.cuatri]
  );
  const porTitulo = titulos(careerData, materias, sim);
  const tituloFinal = porTitulo[porTitulo.length - 1];
  const destrabadas = simularDestrabe(materias, Object.fromEntries(elegidas.map(m => [m.id, 'aprobada' as const])), careerData);
  const electivas = horasElectivas(careerData, materias, ids);
  // Plan de horas: si hoy no te alcanza pero regularizando lo elegido sí, se avisa.
  const umbralHoras = umbralPlanHoras(careerData);
  const horasDespues = horasPorCursar(careerData, { ...materias, ...Object.fromEntries(elegidas.map(m => [m.id, 'cursada' as const])) });
  const entraAlPlanHoras = umbralHoras !== null && horasPorCursar(careerData, materias) > umbralHoras && horasDespues <= umbralHoras;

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

  const fechaCorta = (c: { anio: number; cuatri: 1 | 2 }) => <span className="num">{c.cuatri}C {c.anio}</span>;
  const fecha = (c: { anio: number; cuatri: 1 | 2 }) => <><span className="num">{c.cuatri}</span>º cuatrimestre de <span className="num">{c.anio}</span></>;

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

  // Recursando se ve como cursando, igual que en el Plan.
  const estadoVisible = (id: string) => (recursando(id) ? 'cursando' : materias[id]);
  const textoComision = (m: Materia) => {
    const c = comisionesDe(m).find(x => x.id === borrador.elecciones[m.id]);
    if (c) return `${c.id} · ${diasDe(c)}`;
    if (!m.comisiones?.length) return 'Horario a mano';
    return noSeDicta(m) ? `No se dicta en el ${borrador.cuatri}º` : 'Elegí comisión';
  };
  // Cómo se marca en el plan lo que está en el borrador: borde de acento y la comisión abajo.
  const claseTarjeta = (m: Materia) => {
    if (!(m.id in borrador.elecciones)) return noSeDicta(m) ? 'no-se-dicta' : '';
    const choca = DIAS.some(d => horario[d].some(b => b.materiaId === m.id && enConflicto.has(b.id)));
    return `en-borrador${choca ? ' choca' : ''}`;
  };
  const extraTarjeta = (m: Materia) => {
    if (m.id in borrador.elecciones) return <div className="tarjeta-comision">{textoComision(m)}</div>;
    if (noSeDicta(m)) return <div className="tarjeta-comision">No se dicta en el {borrador.cuatri}º</div>;
    return null;
  };

  // Columna de comisiones de la ficha: las que entran primero, las que chocan al final con el motivo.
  const segundaColumna = (m: Materia) => {
    const incluida = m.id in borrador.elecciones;
    const evaluadas = comisionesDe(m)
      .map(c => ({ c, choques: choquesDeComision(m, c) }))
      .sort((a, b) => Number(a.choques.length > 0) - Number(b.choques.length > 0));
    const choquesPorId = new Map(evaluadas.map(e => [e.c.id, e.choques]));
    return (
      <>
        <div className="md-segunda-titulo">Comisiones · {borrador.cuatri}º cuatrimestre {anioDelCuatri(borrador.cuatri, ahora)}</div>
        <p className="md-tenue md-segunda-ayuda">{incluida ? 'Está en tu cuatrimestre. Tocá otra comisión para cambiarla.' : 'Tocá una comisión para sumarla a tu cuatrimestre.'}</p>
        {m.comisiones?.length ? (
          evaluadas.length ? (
            <ComisionesMateria
              comisiones={evaluadas.map(e => e.c)}
              elegida={borrador.elecciones[m.id]}
              onElegir={id => elegirComision(m.id, id)}
              aviso={c => {
                const ch = choquesPorId.get(c.id) ?? [];
                return ch.length
                  ? <span className="cuatri-choques">se pisa con {ch[0].con}, {ch[0].dia.slice(0, 3)} {ch[0].inicio}–{ch[0].fin}{'otro' in ch[0] ? ` (en el ${ch[0].cuatri}C)` : ''}{ch.length > 1 && ` y ${ch.length - 1} más`}</span>
                  : <span className="cuatri-entra">entra</span>;
              }}
            />
          ) : <p className="vacio-sub">No se dicta en el {borrador.cuatri}º cuatrimestre.</p>
        ) : (
          <>
            <p className="vacio-sub">No hay comisiones cargadas. <Link href={`/materia/${m.id}`} className="ui-link">{detalles[m.id]?.horariosCustom?.length ? 'Editar el horario a mano' : 'Cargar el horario a mano'}</Link></p>
            {!incluida && <button type="button" className="boton" onClick={() => alternar(m)}>Cursarla sin horario</button>}
          </>
        )}
        {incluida && <button type="button" className="boton secundario md-quitar" onClick={() => { alternar(m); setAbierta(null); }}>Quitar del cuatrimestre</button>}
      </>
    );
  };

  const resumen = (
    <section className="cuatri-resumen" aria-label="Cómo te deja en la carrera">
      {porTitulo.map(t => (
        <div key={t.nombre} className="cuatri-resumen-item">
          <h3 className="etiqueta">{t.nombre}</h3>
          {t.faltan.length === 0 ? <p>¡Ya lo tenés!</p> : t.soloFinales ? (
            <>
              <p>Ya cursaste todo: solo te {t.faltan.length === 1 ? 'falta un final' : <>faltan <span className="num">{t.faltan.length}</span> finales</>}.</p>
              <p className="md-tenue">{t.faltan.map(f => f.replace(/^final de /, '')).join(', ')}.</p>
            </>
          ) : (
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
      <div className="cuatri-resumen-item">
        <h3 className="etiqueta">Este cuatrimestre</h3>
        {entraAlPlanHoras && <p className="aviso-plan-horas">Con lo elegido te quedan <span className="num">{horasDespues.toLocaleString('es-AR')}</span> horas por cursar, no más que las <span className="num">{umbralHoras}</span> del último año: el cuatrimestre siguiente podés anotarte sin correlativas (plan de 30 horas).</p>}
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
  );

  return (
    <main className="pantalla cuatri" data-vista={vistaMovil}>
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mi <span>cuatrimestre</span></h1>
          <p className="pantalla-sub">Elegí materias y comisiones: la semana se actualiza al lado. {guardado ? 'Borrador sin confirmar.' : ''}</p>
        </div>
        <div className="horario-controles">
          <Select<Cuatri>
            ariaLabel="Cuatrimestre a armar"
            value={borrador.cuatri}
            onChange={cuatri => actualizar({ ...borrador, cuatri })}
            options={(['1', '2'] as const).map(c => ({ value: c, label: `${c}º cuatrimestre ${anioDelCuatri(c, ahora)}` }))}
          />
        </div>
      </header>

      <div className="cuatri-tabs" role="tablist" aria-label="Vista">
        <button type="button" role="tab" aria-selected={vistaMovil === 'materias'} onClick={() => setVistaMovil('materias')}>Materias</button>
        <button type="button" role="tab" aria-selected={vistaMovil === 'semana'} onClick={() => setVistaMovil('semana')}>
          Semana{pares.length > 0 && <span className="cuatri-choques"> · {pares.length} {pares.length === 1 ? 'choque' : 'choques'}</span>}
        </button>
      </div>

      <div className="cuatri-unica">
        <section className="panel cuatri-panel-materias" aria-label="Materias">
          {candidatas.length === 0 ? (
            <div className="vacio"><p>No hay materias disponibles: revisá tu plan.</p><Link href="/plan" className="boton secundario">Ir al plan</Link></div>
          ) : (
            <PlanAnios
              storageKey="cuatri_ultima_tab"
              visible={(_, estado) => estado !== 'aprobada' && estado !== 'disabled'}
              onMateria={m => setAbierta(m.id)}
              clase={claseTarjeta}
              extra={extraTarjeta}
            />
          )}
        </section>

        <section className="panel cuatri-panel-semana" aria-labelledby="t-semana">
          <div className="panel-cabecera">
            <h2 id="t-semana" className="etiqueta panel-titulo">Tu semana · {borrador.cuatri}º cuatrimestre</h2>
          </div>
          <div className="horario-panel">
            <HorarioSemanal
              horario={horario}
              conflictos={enConflicto}
              alto={380}
            />
          </div>
          {pares.length > 0 && (
            <ul className="cuatri-conflictos" role="alert">
              {pares.map(([a, b]) => (
                <li key={`${a.id}-${b.id}`}>
                  <strong>{a.materia}</strong> y <strong>{b.materia}</strong> se pisan el {a.dia.toLowerCase()}{a.cuatrimestre !== borrador.cuatri && b.cuatrimestre !== borrador.cuatri && a.cuatrimestre !== 'A' ? ` (en el ${a.cuatrimestre}C)` : ''} (<span className="num">{a.inicio}–{a.fin}</span> / <span className="num">{b.inicio}–{b.fin}</span>)
                </li>
              ))}
            </ul>
          )}
          {reacomodo && (
            <p className="cuatri-reacomodo">
              {reacomodo.choques === 0 ? 'Cambiando comisiones no se pisa nada.' : `Cambiando comisiones quedan ${reacomodo.choques} ${reacomodo.choques === 1 ? 'choque' : 'choques'}.`}{' '}
              <button type="button" className="boton secundario" onClick={() => actualizar({ ...borrador, elecciones: { ...borrador.elecciones, ...reacomodo.elecciones } })}>Reacomodar comisiones</button>
            </p>
          )}
          {sinComision.length > 0 && <p className="vacio-sub">Sin comisión elegida (se confirman sin horario): {sinComision.map(m => nombreLimpio(m.name)).join(', ')}.</p>}
        </section>
      </div>

      <div className="cuatri-barra-inferior">
        <span className="num">
          {elegidas.length} {elegidas.length === 1 ? 'elegida' : 'elegidas'} · {conHorario} con horario{horasSemana > 0 && ` · ${horasSemana.toLocaleString('es-AR')} hs/sem`}
          {pares.length > 0 && <span className="cuatri-choques"> · {pares.length} {pares.length === 1 ? 'choque' : 'choques'}</span>}
        </span>
        <button type="button" className="cuatri-termina" onClick={() => setVerResumen(true)} disabled={!elegidas.length}>
          {tituloFinal?.egreso ? <>Terminás: {fechaCorta(tituloFinal.egreso)}</> : 'Ver cómo te deja'}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
        <span className="cuatri-barra-acciones">
          {listo && <span className="nota-resultado bien">¡Listo! Tu cuatrimestre quedó guardado.</span>}
          <button type="button" className="boton" disabled={!elegidas.length || guardando} onClick={() => setConfirmando(true)}>
            {guardando ? 'Guardando…' : 'Confirmar'}
          </button>
        </span>
      </div>

      <MateriaDetailModal
        isOpen={!!materiaAbierta}
        onClose={() => setAbierta(null)}
        subject={materiaAbierta ?? null}
        estadoActual={materiaAbierta ? estadoVisible(materiaAbierta.id) : 'available'}
        materias={materias}
        detalles={detalles}
        careerData={careerData}
        onCambiarEstado={accion => materiaAbierta && cambiarEstadoMateria(materiaAbierta.id, accion)}
        segunda={materiaAbierta && segundaColumna(materiaAbierta)}
      />

      {verResumen && (
        <PanelLateral ariaLabel="Cómo te deja en la carrera" onCerrar={() => setVerResumen(false)}>
          <div className="md">
            <div className="md-cabecera">
              <h2 className="md-titulo">Cómo te deja en la carrera</h2>
              <p className="pantalla-sub">Si cursás y aprobás lo elegido, a este ritmo.</p>
            </div>
            {resumen}
          </div>
        </PanelLateral>
      )}

      <ConfirmModal
        isOpen={confirmando}
        title={pares.length ? 'Hay horarios que se pisan' : 'Confirmar cuatrimestre'}
        message={`Vas a marcar ${elegidas.length} ${elegidas.length === 1 ? 'materia' : 'materias'} como "cursando" (las cursadas, como recursando) con las comisiones elegidas.${pares.length ? ` Hay ${pares.length} ${pares.length === 1 ? 'choque' : 'choques'} de horario: confirmá solo si ya lo arreglaste con la cátedra.` : ''}${sinComision.length ? ` ${sinComision.length} sin comisión quedan sin horario.` : ''} Las que destildaste no se modifican.`}
        confirmText={pares.length ? 'Confirmar igual' : 'Confirmar'}
        onConfirm={confirmar}
        onCancel={() => setConfirmando(false)}
      />
    </main>
  );
}
