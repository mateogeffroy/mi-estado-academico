'use client';

import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora } from '../../src/context/useCursada';
import { getCuatrimestreActual } from '../../src/lib/data/calendario';
import { construirHorarioSemanal, DIAS, nombreLimpio } from '../../src/domain/services/agenda';
import { Borrador, conflictos } from '../../src/domain/services/cuatrimestre';
import { Materia } from '../../src/domain/entities/Materia';
import { detalleVacio } from '../../src/domain/entities/Progreso';
import Select from '../../src/components/ui/Select';
import HorarioSemanal from '../../src/components/HorarioSemanal';
import ConfirmModal from '../../src/components/ConfirmModal';
import DuracionTag from '../../src/components/ui/DuracionTag';
import { carreraDeComision, carreraPropia } from '../../src/domain/services/comisiones';
import { horasElectivas, horasSemanales } from '../../src/domain/services/electivas';
import { simularDestrabe } from '../../src/domain/services/simularDestrabe';
import { proyectarEgreso } from '../../src/domain/services/proyeccion';

const KEY = 'borradorCuatrimestre';
type Cuatri = '1' | '2';

const compatible = (duration: string | undefined, cuatri: Cuatri) => !duration || duration === 'A' || duration === 'C' || duration === cuatri;

export default function Cuatrimestre() {
  const { careerData, careerId, materias, detalles, stats, cambiarEstadoMateria, actualizarDetalleMateria } = usePlan();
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

  const candidatas = careerData.ALL.filter(
    m => !m.isElectivePlaceholder && ['available', 'cursando', 'cursada'].includes(materias[m.id])
  );
  // Cursadas sin final: se pueden recursar (p. ej. para promocionar). Siguen
  // 'cursada' para no romper correlatividades; se marcan con recursando.
  const recursando = (id: string) => materias[id] === 'cursada' && !!detalles[id]?.recursando;
  const paraRecursar = candidatas.filter(m => materias[m.id] === 'cursada');

  const borrador: Borrador = guardado ?? {
    cuatri: getCuatrimestreActual(),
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

  // Agrupadas por nivel; las electivas toman el nivel de ELECTIVAS.
  const nivelElectiva = new Map(Object.entries(careerData.ELECTIVAS ?? {}).flatMap(([n, ms]) => ms.map(m => [m.id, Number(n)] as const)));
  const porNivel = new Map<number, { obligatorias: Materia[]; electivas: Materia[] }>();
  for (const m of candidatas.filter(m => materias[m.id] !== 'cursada')) {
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
    // Las de tu carrera primero; las de otras carreras quedan disponibles abajo.
    const todas = (m.comisiones ?? []).filter(c => compatible(c.duration, borrador.cuatri));
    const comisiones = [...todas.filter(c => carreraDeComision(c.id) === propia), ...todas.filter(c => carreraDeComision(c.id) !== propia)];
    return (
      <li key={m.id} className={`cuatri-materia${incluida ? ' incluida' : ''}`}>
        <button type="button" role="checkbox" aria-checked={incluida} className="cuatri-check" onClick={() => alternar(m)}>
          <span className="cuatri-caja" aria-hidden="true">{incluida ? '✓' : ''}</span>
          {m.num && <span className="cuatri-num num">{m.num}</span>}
          <span className="cuatri-nombre">{nombreLimpio(m.name)}</span>
          <span className="cuatri-datos">
            {horasSemanales(m.hours) && <span className="num md-tenue">{horasSemanales(m.hours)} hs</span>}
            <DuracionTag duration={m.duration} />
            {materias[m.id] === 'cursando' && <span className="cuatri-estado">cursando</span>}
            {recursando(m.id) && <span className="cuatri-estado">recursando</span>}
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
                options={comisiones.map(c => ({ value: c.id, label: `${c.id} · ${c.dias.map(d => `${d.nombre.slice(0, 3)} ${d.inicio}`).join(', ')}` }))}
              />
            ) : <span className="vacio-sub">Sin comisiones este cuatrimestre</span>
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

  // Resumen: carga semanal, egreso si se aprueba todo a este ritmo, qué destraba y electivas.
  const horasSemana = elegidas.reduce((n, m) => n + (horasSemanales(m.hours) ?? 0), 0);
  const actual = getCuatrimestreActual(ahora);
  // El egreso se cuenta desde el cuatrimestre que se arma (puede ser el que viene).
  const desde = borrador.cuatri === actual ? ahora : borrador.cuatri === '1' ? new Date(ahora.getFullYear() + 1, 2, 1) : new Date(ahora.getFullYear(), 7, 1);
  const restantes = Math.max(stats.totalMaterias - stats.aprobadas, 0);
  const egreso = restantes > 0 ? proyectarEgreso(restantes, elegidas.length, desde) : null;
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
  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7));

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

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mi <span>cuatrimestre</span></h1>
          <p className="pantalla-sub">Elegí qué cursar y en qué comisión. Es un borrador hasta que lo confirmes.</p>
        </div>
        <div className="horario-controles">
          <Select<Cuatri>
            ariaLabel="Cuatrimestre a armar"
            value={borrador.cuatri}
            onChange={cuatri => actualizar({ ...borrador, cuatri })}
            options={[{ value: '1', label: '1º cuatrimestre' }, { value: '2', label: '2º cuatrimestre' }]}
          />
        </div>
      </header>

      <div className="cuatri-grilla">
        <section className="panel cuatri-lista" aria-labelledby="t-materias">
          <h2 id="t-materias" className="etiqueta panel-titulo">Podés cursar</h2>
          {candidatas.length === 0 ? (
            <div className="vacio"><p>No hay materias disponibles: revisá tu plan.</p><Link href="/plan" className="boton secundario">Ir al plan</Link></div>
          ) : (
            <ul>
              {grupos.map(([nivel, { obligatorias, electivas }]) => (
                <Fragment key={nivel}>
                  {obligatorias.length > 0 && <li className="cuatri-nivel etiqueta">{nivel ? `${nivel}° nivel` : 'Ingreso'}</li>}
                  {obligatorias.map(fila)}
                  {electivas.length > 0 && (
                    <li className="cuatri-nivel cuatri-nivel-electivas">
                      <button type="button" aria-expanded={abierto(nivel)} onClick={() => setAbiertas(a => ({ ...a, [nivel]: !abierto(nivel) }))}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                        Electivas{nivel ? ` de ${nivel}° nivel` : ''}
                        {horasDe.has(nivel)
                          ? <span className="md-tenue num">· {horasDe.get(nivel)!.aprobadas}/{horasDe.get(nivel)!.objetivo} hs{bloqueCompleto(nivel) ? ' · completas' : ''}</span>
                          : bloqueCompleto(nivel) && <span className="md-tenue">· completas</span>}
                      </button>
                    </li>
                  )}
                  {abierto(nivel) && electivas.map(fila)}
                </Fragment>
              ))}
              {paraRecursar.length > 0 && (
                <>
                  <li className="cuatri-nivel etiqueta">Para recursar</li>
                  <li className="cuatri-ayuda">Cursadas sin final. Siguen contando como cursadas para las correlativas.</li>
                  {paraRecursar.map(fila)}
                </>
              )}
            </ul>
          )}
        </section>

        <section className="panel cuatri-vista" aria-labelledby="t-vista">
          <div className="panel-cabecera">
            <h2 id="t-vista" className="etiqueta panel-titulo">Cómo queda tu semana</h2>
            <span className="num md-tenue">{elegidas.length} {elegidas.length === 1 ? 'materia' : 'materias'}{horasSemana > 0 && ` · ${horasSemana} hs/sem`}</span>
          </div>
          <div className="horario-panel">
            <HorarioSemanal horario={horario} lunes={lunes} conflictos={enConflicto} />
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
          {elegidas.length > 0 && (
            <div className="cuatri-resumen">
              <div>
                <h3 className="etiqueta">Si aprobás todo</h3>
                {egreso
                  ? <p>A <span className="num">{elegidas.length}</span> {elegidas.length === 1 ? 'materia' : 'materias'} por cuatrimestre te recibís en el <strong><span className="num">{egreso.cuatri}</span>º cuatrimestre de <span className="num">{egreso.anio}</span></strong>.</p>
                  : <p>Con esto terminás el plan.</p>}
                {destrabadas.length > 0 && (
                  <p className="md-tenue">Destrabás: {destrabadas.slice(0, 6).map(d => nombreLimpio(d.materia.name)).join(', ')}{destrabadas.length > 6 && ` y ${destrabadas.length - 6} más`}.</p>
                )}
              </div>
              {electivas.length > 0 && (
                <div>
                  <h3 className="etiqueta">Horas electivas</h3>
                  <ul className="cuatri-electivas">
                    {electivas.map(h => {
                      const pct = (n: number) => `${Math.min(n / h.objetivo, 1) * 100}%`;
                      return (
                        <li key={h.nivel}>
                          <span className="num">{h.nivel}°</span>
                          <span className="cuatri-barra" aria-hidden="true">
                            <span className="b-aprobada" style={{ width: pct(h.aprobadas) }} />
                            <span className="b-curso" style={{ width: pct(h.enCurso) }} />
                            <span className="b-borrador" style={{ width: pct(h.borrador) }} />
                          </span>
                          <span className="num">{h.aprobadas + h.enCurso}/{h.objetivo} hs{h.borrador > 0 && <span className="md-tenue"> (+{h.borrador})</span>}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="vacio-sub">Verde: aprobadas · amarillo: cursando o sin final · celeste: en este borrador.</p>
                </div>
              )}
            </div>
          )}
          <div className="cuatri-acciones">
            {listo && <span className="nota-resultado bien">¡Listo! Tu cuatrimestre quedó guardado.</span>}
            <button type="button" className="boton" disabled={!elegidas.length || guardando} onClick={() => setConfirmando(true)}>
              {guardando ? 'Guardando…' : 'Confirmar cuatrimestre'}
            </button>
          </div>
        </section>
      </div>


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
