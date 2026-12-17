'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora } from '../../src/context/useCursada';
import { anioDelCuatri, cuatriParaArmar } from '../../src/lib/data/calendario';
import { nombreLimpio } from '../../src/domain/services/agenda';
import { evaluarCorrelatividades } from '../../src/domain/services/evaluarCorrelatividades';
import { armarRoadmap, Item, Prioridad } from '../../src/domain/services/roadmap';
import { Cuatri, simularCarrera, titulos } from '../../src/domain/services/simularCarrera';
import DuracionTag from '../../src/components/ui/DuracionTag';
import { dictado } from '../../src/domain/services/dictado';

type Vista = 'estado' | 'ideal';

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
  const [vista, setVista] = useState<Vista>('estado');

  // Desde tu estado: lo que cursás hoy es el primer cuatrimestre del camino.
  const borrador = useMemo(
    () => careerData.ALL.filter(m => !m.isElectivePlaceholder && (materias[m.id] === 'cursando' || (materias[m.id] === 'cursada' && detalles[m.id]?.recursando))).map(m => m.id),
    [careerData, materias, detalles]
  );
  const cuatri = cuatriParaArmar(ahora);
  const inicio: Cuatri = { anio: anioDelCuatri(cuatri, ahora), cuatri: Number(cuatri) as 1 | 2 };
  const [ritmo, setRitmo] = useState(() => Math.max(borrador.length, 4));

  const roadmap = useMemo(() => {
    if (vista === 'ideal') {
      // Plan ideal: la carrera desde cero como la ordena el plan, cada materia
      // en su año (las electivas, en el de su nivel) y sin tope de materias.
      const vacio = evaluarCorrelatividades({}, careerData);
      const nivelElectiva = new Map(Object.entries(careerData.ELECTIVAS ?? {}).flatMap(([n, ms]) => ms.map(m => [m.id, Number(n)] as const)));
      const noAntes = Object.fromEntries(careerData.ALL.map(m => [m.id, { anio: Math.max(1, nivelElectiva.get(m.id) ?? m.level ?? 1), cuatri: 1 as const }]));
      return armarRoadmap(careerData, vacio, [], { anio: 1, cuatri: 1 }, 99, { noAntes });
    }
    return armarRoadmap(careerData, materias, borrador, inicio, ritmo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista, careerData, materias, borrador, ritmo, inicio.anio, inicio.cuatri]);

  // ¿Una materia más por cuatrimestre te adelanta la fecha?
  const conUnaMas = useMemo(
    () => (vista === 'estado' ? simularCarrera(careerData, materias, borrador, inicio, ritmo + 1).final : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vista, careerData, materias, borrador, ritmo, inicio.anio, inicio.cuatri]
  );

  const ideal = vista === 'ideal';
  const etiqueta = (c: Cuatri) => (ideal ? `Año ${c.anio} · ${c.cuatri}º cuatri` : `${c.cuatri}º cuatri ${c.anio}`);
  const fechaLarga = (c: Cuatri) => (ideal
    ? <>el <span className="num">{c.cuatri}</span>º cuatrimestre del año <span className="num">{c.anio}</span></>
    : <>el <span className="num">{c.cuatri}</span>º cuatrimestre de <span className="num">{c.anio}</span></>);
  const { sim } = roadmap;
  const porTitulo = ideal ? [] : titulos(careerData, materias, sim);
  const intermedio = porTitulo.length > 1 ? porTitulo[0] : null;
  const prioridadDe = new Map(roadmap.cursadas.map(i => [i.materia.id, i]));
  const adelanta = conUnaMas && sim.final && conUnaMas.anio * 2 + conUnaMas.cuatri < sim.final.anio * 2 + sim.final.cuatri;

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
          <div className="rm-vistas" role="tablist" aria-label="Vista del roadmap">
            <button type="button" role="tab" aria-selected={!ideal} onClick={() => setVista('estado')}>Desde tu estado</button>
            <button type="button" role="tab" aria-selected={ideal} onClick={() => setVista('ideal')}>Plan ideal</button>
          </div>
          {!ideal && (
            <div className="rm-ritmo" role="group" aria-label="Materias por cuatrimestre">
              <span className="md-tenue">Materias por cuatrimestre</span>
              <button type="button" className="ui-icon-btn" aria-label="Una materia menos" disabled={ritmo <= 1} onClick={() => setRitmo(r => r - 1)}>−</button>
              <strong className="num" aria-live="polite">{ritmo}</strong>
              <button type="button" className="ui-icon-btn" aria-label="Una materia más" disabled={ritmo >= 10} onClick={() => setRitmo(r => r + 1)}>+</button>
            </div>
          )}
        </div>
      </header>

      <section className="panel rm-destino" aria-label="Cuándo te recibís">
        {sim.final ? (
          <p className="rm-fecha">{ideal ? 'Sin atrasos, la carrera se cursa hasta' : 'Terminás de cursar en'} <strong>{fechaLarga(sim.final)}</strong>.</p>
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
          {!ideal && sim.sinCorrelativasDesde && (
            <li className="rm-nota-30">
              Desde {fechaLarga(sim.sinCorrelativasDesde)} no rigen correlativas: lo que te queda no supera las horas del último año (plan de 30 horas).
            </li>
          )}
          {adelanta && <li>Con <span className="num">{ritmo + 1}</span> por cuatrimestre terminarías en {fechaLarga(conUnaMas!)}.</li>}
          {!ideal && <li className="md-tenue">Supone que aprobás lo que cursás y rendís los finales pendientes en las próximas mesas.</li>}
        </ul>
      </section>

      <div className="rm-leyenda" aria-label="Qué significa cada prioridad">
        {([1, 2, 3] as const).map(p => <span key={p}>{pill(p)} {PRIORIDAD[p].ayuda}</span>)}
      </div>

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
