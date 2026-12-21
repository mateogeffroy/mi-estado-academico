'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../../src/context/PlanContext';
import { useAhora } from '../../../src/context/useCursada';
import { anioDelCuatri, cuatriParaArmar } from '../../../src/lib/data/calendario';
import { nombreLimpio } from '../../../src/domain/services/agenda';
import { evaluarCorrelatividades } from '../../../src/domain/services/evaluarCorrelatividades';
import { armarRoadmap, Item, Prioridad } from '../../../src/domain/services/roadmap';
import { Cuatri, optimizarCarrera, titulos } from '../../../src/domain/services/simularCarrera';
import { MateriasEstado } from '../../../src/domain/entities/Progreso';
import { Materia } from '../../../src/domain/entities/Materia';
import DuracionTag from '../../../src/components/ui/DuracionTag';
import { diasDe } from '../../../src/components/materia/ComisionesMateria';
import { dictado } from '../../../src/domain/services/dictado';

const PRIORIDAD: Record<Prioridad, { nombre: string; ayuda: string }> = {
  1: { nombre: 'Crítica', ayuda: 'Si se atrasa, se atrasa tu recibida.' },
  2: { nombre: 'Importante', ayuda: 'Destraba otras materias, pero tiene margen.' },
  3: { nombre: 'Flexible', ayuda: 'Podés moverla sin cambiar la fecha.' },
};

// Roadmap: el camino a la recibida cuatrimestre por cuatrimestre, con la
// prioridad de cada materia medida simulando qué pasa si se atrasa.
export default function Roadmap() {
  const { careerData, materias, detalles } = usePlan();
  const ahora = useAhora();

  // Lo anotado como cursando (y las recursadas): se compara contra el recomendado.
  const borrador = useMemo(
    () => careerData.ALL.filter(m => !m.isElectivePlaceholder && (materias[m.id] === 'cursando' || (materias[m.id] === 'cursada' && detalles[m.id]?.recursando))).map(m => m.id),
    [careerData, materias, detalles]
  );
  const cuatri = cuatriParaArmar(ahora);
  const inicio: Cuatri = { anio: anioDelCuatri(cuatri, ahora), cuatri: Number(cuatri) as 1 | 2 };
  const [ritmo, setRitmo] = useState(() => Math.max(borrador.length, 4));
  // El recomendado no se ata a lo anotado: lo cursando vuelve a estar libre
  // (una recursada queda con su final pendiente).
  const libres = useMemo(() => {
    const e: MateriasEstado = { ...materias };
    for (const id of Object.keys(e)) if (e[id] === 'cursando') e[id] = 'available';
    return evaluarCorrelatividades(e, careerData);
  }, [materias, careerData]);

  const roadmap = useMemo(
    () => armarRoadmap(careerData, libres, [], inicio, ritmo),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [careerData, libres, ritmo, inicio.anio, inicio.cuatri]
  );

  // ¿Una materia más por cuatrimestre adelanta la fecha? ¿Y con lo que anotaste, a dónde llegás?
  const { conUnaMas, conAnotado } = useMemo(() => {
    const comisiones = Object.fromEntries(borrador.flatMap(id => (detalles[id]?.comision ? [[id, detalles[id].comision!]] : [])));
    return {
      conUnaMas: optimizarCarrera(careerData, libres, [], inicio, ritmo + 1).sim.final,
      conAnotado: borrador.length ? optimizarCarrera(careerData, materias, borrador, inicio, ritmo, { comisiones }).sim.final : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [careerData, libres, materias, borrador, detalles, ritmo, inicio.anio, inicio.cuatri]);

  const etiqueta = (c: Cuatri) => `${c.cuatri}º cuatri ${c.anio}`;
  const fechaLarga = (c: Cuatri) => <>el <span className="num">{c.cuatri}</span>º cuatrimestre de <span className="num">{c.anio}</span></>;
  const { sim } = roadmap;
  const porTitulo = titulos(careerData, materias, sim);
  const intermedio = porTitulo.length > 1 ? porTitulo[0] : null;
  const prioridadDe = new Map(roadmap.cursadas.map(i => [i.materia.id, i]));
  const idx = (c: Cuatri | null) => (c ? c.anio * 2 + c.cuatri : Infinity);
  const adelanta = conUnaMas && idx(conUnaMas) < idx(sim.final);
  const ganaElectivas = idx(sim.final) < idx(roadmap.porNivel.final);
  const electivasPendientes = roadmap.electivas.filter(e => e.hechas < e.objetivo || e.plan.length);

  // Lo anotado contra el primer cuatrimestre recomendado.
  const primero = sim.pasos[0] && idx(sim.pasos[0].cuatri) === idx(inicio) ? sim.pasos[0].inicia.map(x => x.materia) : [];
  const porId = new Map(careerData.ALL.map(m => [m.id, m]));
  // Lo anotado que no se dicta este cuatrimestre (p. ej. una del 2º) no sobra: va más adelante.
  const seDictaAhora = (m: Materia) => { const d = dictado(m); return d === 'C' || d === 'A' || Number(d) === inicio.cuatri; };
  const sobran = borrador.map(id => porId.get(id)!).filter(m => seDictaAhora(m) && !primero.some(x => x.id === m.id));
  const faltan = primero.filter(m => !borrador.includes(m.id));
  const atrasoAnotado = conAnotado === null ? null : idx(conAnotado) - idx(sim.final);

  const motivo = (i: Item) => (i.prioridad === 1
    ? `Si se atrasa, te recibís ${i.atraso >= 99 ? 'mucho' : i.atraso === 1 ? 'un cuatrimestre' : `${i.atraso} cuatrimestres`} después.`
    : PRIORIDAD[i.prioridad].ayuda);

  const pill = (p: Prioridad) => <span className={`rm-prioridad p${p}`}><span className="num">{p}</span> {PRIORIDAD[p].nombre}</span>;

  return (
    <main className="pantalla roadmap">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mi <span>roadmap</span></h1>
          <p className="pantalla-sub">Qué cursar y en qué orden para recibirte lo antes posible.</p>
        </div>
        <div className="rm-controles">
          <div className="rm-ritmo" role="group" aria-label="Materias por cuatrimestre">
            <span className="md-tenue">Materias por cuatrimestre</span>
            <button type="button" className="ui-icon-btn" aria-label="Una materia menos" disabled={ritmo <= 1} onClick={() => setRitmo(r => r - 1)}>−</button>
            <strong className="num" aria-live="polite">{ritmo}</strong>
            <button type="button" className="ui-icon-btn" aria-label="Una materia más" disabled={ritmo >= 10} onClick={() => setRitmo(r => r + 1)}>+</button>
          </div>
        </div>
      </header>

      <section className="panel rm-destino" aria-label="Cuándo te recibís">
        {sim.final ? (
          <p className="rm-fecha">Por el camino más corto terminás de cursar en <strong>{fechaLarga(sim.final)}</strong>.</p>
        ) : (
          <p className="rm-fecha">Con las materias cargadas no se llega a completar la carrera: revisá las electivas disponibles.</p>
        )}
        <ul className="rm-notas">
          {intermedio && (
            <li>
              {intermedio.nombre}: {intermedio.faltan.length === 0 ? 'ya lo tenés.' : intermedio.soloFinales
                ? <>ya lo cursaste, te {intermedio.faltan.length === 1 ? 'falta un final' : <>faltan <span className="num">{intermedio.faltan.length}</span> finales</>}.</>
                : intermedio.egreso ? <>lo terminás de cursar en {fechaLarga(intermedio.egreso)}.</> : 'no se llega a completar.'}
            </li>
          )}
          {sim.sinCorrelativasDesde && (
            <li className="rm-nota-30">
              Desde {fechaLarga(sim.sinCorrelativasDesde)} no rigen correlativas: lo que te queda no supera las horas del último año (plan de 30 horas).
            </li>
          )}
          {adelanta && <li>Con <span className="num">{ritmo + 1}</span> por cuatrimestre terminarías en {fechaLarga(conUnaMas!)}.</li>}
          {<li className="md-tenue">Supone que aprobás lo que cursás y rendís los finales pendientes en las próximas mesas.</li>}
        </ul>
      </section>

      {borrador.length > 0 && (
        <section className="panel rm-bloque" aria-labelledby="t-anotado">
          <h2 id="t-anotado" className="etiqueta panel-titulo">Lo que anotaste</h2>
          <p className={`rm-veredicto${atrasoAnotado ? ' atrasa' : ''}`}>
            {atrasoAnotado === null ? 'Con lo que anotaste no se llega a completar la carrera.'
              : atrasoAnotado <= 0 ? <>Va bien: con lo que anotaste también terminás en {fechaLarga(conAnotado!)}.</>
              : <>Con lo que anotaste terminás en {fechaLarga(conAnotado!)}: {atrasoAnotado === 1 ? 'un cuatrimestre' : <><span className="num">{atrasoAnotado}</span> cuatrimestres</>} después que por el camino recomendado.</>}
          </p>
          {(faltan.length > 0 || sobran.length > 0) && (
            <ul className="rm-notas">
              {faltan.length > 0 && <li>El recomendado para {etiqueta(inicio)} suma: {faltan.map(m => nombreLimpio(m.name)).join(', ')}.</li>}
              {sobran.length > 0 && <li>Anotaste y no hace falta ahora: {sobran.map(m => `${nombreLimpio(m.name)}${materias[m.id] === 'cursada' ? ' (recursar)' : ''}`).join(', ')}.</li>}
            </ul>
          )}
          {atrasoAnotado !== 0 && <p className="rm-notas"><Link href="/cuatrimestre" className="ui-link">Cambiar lo anotado en Cuatrimestre</Link></p>}
        </section>
      )}

      <div className="rm-leyenda" aria-label="Qué significa cada prioridad">
        {([1, 2, 3] as const).map(p => <span key={p}>{pill(p)} {PRIORIDAD[p].ayuda}</span>)}
      </div>

      {electivasPendientes.length > 0 && (
        <section className="panel rm-bloque" aria-labelledby="t-electivas">
          <h2 id="t-electivas" className="etiqueta panel-titulo">Electivas</h2>
          {ganaElectivas && (
            <p className="rm-electivas-clave">
              Adelantar electivas te hace terminar antes: dejándolas para el final terminarías en {roadmap.porNivel.final ? fechaLarga(roadmap.porNivel.final) : 'mucho más tarde'}.
              {sim.sinCorrelativasDesde && <> Además suman para el plan de 30 horas, que rige desde {fechaLarga(sim.sinCorrelativasDesde)}.</>}
            </p>
          )}
          <ul className="rm-electivas">
            {electivasPendientes.map(e => {
              const conPlan = Math.min(e.objetivo, e.hechas + e.plan.reduce((n, x) => n + (x.materia.annualHours ?? 0), 0));
              return (
                <li key={e.nivel}>
                  <div className="rm-electivas-cabeza">
                    <strong><span className="num">{e.nivel}</span>º nivel</strong>
                    <span className="md-tenue"><span className="num">{e.hechas}</span> de <span className="num">{e.objetivo}</span> hs anuales hechas</span>
                  </div>
                  <div className="rm-barra" aria-hidden="true">
                    <span className="hechas" style={{ width: `${(Math.min(e.hechas, e.objetivo) / e.objetivo) * 100}%` }} />
                    <span className="plan" style={{ width: `${((conPlan - Math.min(e.hechas, e.objetivo)) / e.objetivo) * 100}%` }} />
                  </div>
                  {e.plan.length > 0 && (
                    <ul className="rm-electivas-plan">
                      {e.plan.map(x => (
                        <li key={x.materia.id}>
                          <Link href={`/materia/${x.materia.id}`} className="rm-nombre">{nombreLimpio(x.materia.name)}</Link>
                          <span className="md-tenue"> · <span className="num">{x.materia.annualHours}</span> hs · {etiqueta(x.cuatri)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {roadmap.finales.length > 0 && (
        <section className="panel rm-bloque" aria-labelledby="t-finales">
          <h2 id="t-finales" className="etiqueta panel-titulo">Finales pendientes</h2>
          <ul className="rm-lista">
            {roadmap.finales.map(f => (
              <li key={f.materia.id} className={`rm-item p${f.prioridad}`}>
                {pill(f.prioridad)}
                <span className="rm-item-texto">
                  <Link href={`/materia/${f.materia.id}`} className="rm-nombre">Final de {nombreLimpio(f.materia.name)}</Link>
                  <span className="md-tenue">{f.prioridad === 1 ? motivo(f) : f.prioridad === 2 ? 'Destraba materias que piden esta aprobada.' : 'Sin apuro para la recibida.'}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ol className="rm-camino" aria-label="El camino, cuatrimestre por cuatrimestre">
        {sim.pasos.map(p => {
          const items = p.inicia.map(x => prioridadDe.get(x.materia.id)!).sort((a, b) => a.prioridad - b.prioridad);
          const comisionDe = new Map(p.inicia.map(x => [x.materia.id, x.materia.comisiones?.find(c => c.id === x.comision)]));
          return (
            <li key={`${p.cuatri.anio}-${p.cuatri.cuatri}`} className="rm-paso">
              <div className="rm-paso-cuando">
                <span className="rm-punto" aria-hidden="true" />
                <h3>{etiqueta(p.cuatri)}</h3>
                <span className="md-tenue num">{items.length} {items.length === 1 ? 'materia' : 'materias'}</span>
              </div>
              <ul className="rm-lista">
                {items.map(i => (
                  <li key={i.materia.id} className={`rm-item p${i.prioridad}`}>
                    {pill(i.prioridad)}
                    <span className="rm-item-texto">
                      <Link href={`/materia/${i.materia.id}`} className="rm-nombre">{nombreLimpio(i.materia.name)}</Link>
                      <span className="md-tenue">
                        {motivo(i)}
                        {i.termina && i.inicio && (i.termina.anio !== i.inicio.anio || i.termina.cuatri !== i.inicio.cuatri) && ` Anual: termina en ${etiqueta(i.termina)}.`}
                      </span>
                      {comisionDe.get(i.materia.id) && (
                        <span className="rm-comision">Comisión {comisionDe.get(i.materia.id)!.id} · {diasDe(comisionDe.get(i.materia.id)!)}</span>
                      )}
                    </span>
                    <span className="rm-item-tags"><DuracionTag duration={dictado(i.materia)} /></span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
