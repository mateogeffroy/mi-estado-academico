'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora, useCursada } from '../../src/context/useCursada';
import { diasHasta, proximosExamenes, ExamenProximo } from '../../src/domain/services/examenes';
import { notaNecesaria, ReglaPromocion, ResultadoPromocion } from '../../src/domain/services/promocion';
import { EventoAcademico } from '../../src/domain/entities/Progreso';
import { ETIQUETA_TIPO } from '../../src/domain/services/eventos';
import { eventosRepository } from '../../src/infrastructure/repositorios';
import { actualizarEvento } from '../../src/application/useCases/gestionarEventos';
import { guardarRegla, leerReglas, REGLA_SUGERIDA } from '../../src/lib/reglasPromocion';
import { formatearFechaCorta } from '../../src/components/ui/DateField';
import GradePicker from '../../src/components/ui/GradePicker';
import CuentaRegresiva from '../../src/components/inicio/CuentaRegresiva';
import AsignarFinal from '../../src/components/examenes/AsignarFinal';
import FormEvento from '../../src/components/examenes/FormEvento';
import ProLock from '../../src/components/pro/ProLock';

type Pestania = 'proximos' | 'notas';

function agruparPorSemana(examenes: ExamenProximo[], hoy: Date) {
  const finDeSemana = 7 - ((hoy.getDay() + 6) % 7) - 1; // días hasta el domingo
  const grupos: { titulo: string; items: ExamenProximo[] }[] = [
    { titulo: 'Esta semana', items: [] },
    { titulo: 'La semana que viene', items: [] },
    { titulo: 'Más adelante', items: [] },
  ];
  for (const e of examenes) grupos[e.dias <= finDeSemana ? 0 : e.dias <= finDeSemana + 7 ? 1 : 2].items.push(e);
  return grupos.filter(g => g.items.length);
}

function textoResultado(r: ResultadoPromocion, proximo: EventoAcademico | undefined) {
  switch (r.estado) {
    case 'promociona': return { texto: 'Promocionás con las notas que tenés.', tono: 'bien' };
    case 'imposible': return { texto: 'Con estas notas ya no llegás a promocionar.', tono: 'mal' };
    case 'necesita': return { texto: `Necesitás ${r.nota} ${proximo ? `en ${proximo.nombre}` : 'en los parciales que faltan'} para promocionar.`, tono: 'neutro' };
    default: return null;
  }
}

export default function Examenes() {
  const ahora = useAhora();
  const { careerData, detalles, materias, user } = usePlan();
  const { actualizarDetalleMateria } = usePlan();
  const { cursando, eventos, nombreDe } = useCursada();
  const [pestania, setPestania] = useState<Pestania>('proximos');
  const [agregando, setAgregando] = useState(false);
  const [reglas, setReglas] = useState<Record<string, ReglaPromocion>>(() => leerReglas());
  const [editandoRegla, setEditandoRegla] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<ReglaPromocion>({ promedio: 7, minimoParcial: 6 });
  const [notaPara, setNotaPara] = useState<string | null>(null);

  const examenes = proximosExamenes(eventos, nombreDe, ahora);
  const universidad = careerData.careerInfo?.universidad ?? '';
  const sugerida = Object.entries(REGLA_SUGERIDA).find(([u]) => universidad.startsWith(u))?.[1] ?? { promedio: 7, minimoParcial: 6 };
  const cursadas = careerData.ALL.filter(m => materias[m.id] === 'cursada' && !m.isElectivePlaceholder);
  const opcionesMateria = cursando.map(m => ({ value: m.id, label: nombreDe(m.id) }));

  const abrirRegla = (materiaId: string) => {
    setBorrador(reglas[materiaId] ?? sugerida);
    setEditandoRegla(materiaId);
  };

  const confirmarRegla = (materiaId: string) => {
    guardarRegla(materiaId, borrador);
    setReglas(leerReglas());
    setEditandoRegla(null);
  };

  const cargarNota = async (ev: EventoAcademico, nota: number) => {
    if (!user) return;
    await actualizarEvento(user.id, ev.id, { nota }, eventosRepository);
    await actualizarDetalleMateria(ev.materiaId, d => ({ ...d, eventos: (d.eventos ?? []).map(x => (x.id === ev.id ? { ...x, nota } : x)) }));
    setNotaPara(null);
  };

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1>Exámenes</h1>
          <p className="pantalla-sub">
            {examenes.length ? <>Próximo en <span className="num">{examenes[0].dias === 0 ? 'hoy' : `${examenes[0].dias} días`}</span>: {examenes[0].materia}</> : 'Sin exámenes por delante'}
          </p>
        </div>
        <button type="button" className="boton" onClick={() => setAgregando(a => !a)}>{agregando ? 'Cancelar' : '+ Agregar examen'}</button>
      </header>

      {agregando && (
        <section className="panel">
          {opcionesMateria.length ? (
            <FormEvento materias={opcionesMateria} onListo={() => setAgregando(false)} />
          ) : (
            <div className="vacio"><p>Primero marcá qué materias estás cursando.</p><Link href="/cuatrimestre" className="ui-link">Armá tu cuatrimestre</Link></div>
          )}
        </section>
      )}

      <div className="pestanias" role="tablist">
        <button role="tab" aria-selected={pestania === 'proximos'} className={`pestania${pestania === 'proximos' ? ' activa' : ''}`} onClick={() => setPestania('proximos')}>Próximos</button>
        <button role="tab" aria-selected={pestania === 'notas'} className={`pestania${pestania === 'notas' ? ' activa' : ''}`} onClick={() => setPestania('notas')}>Notas y promoción</button>
      </div>

      {pestania === 'proximos' ? (
        <>
          {examenes.length === 0 ? (
            <section className="panel"><CuentaRegresiva examenes={[]} /></section>
          ) : (
            agruparPorSemana(examenes, ahora).map(g => (
              <section key={g.titulo} className="panel">
                <h2 className="etiqueta panel-titulo">{g.titulo}</h2>
                <CuentaRegresiva examenes={g.items} limite={50} />
              </section>
            ))
          )}
          {cursadas.length > 0 && (
            <section className="panel" aria-labelledby="finales-pendientes">
              <h2 id="finales-pendientes" className="etiqueta panel-titulo">Finales para rendir</h2>
              <ul className="af-lista">
                {cursadas.map(m => (
                  <li key={m.id}>
                    <Link href={`/materia/${m.id}`} className="af-materia">{nombreDe(m.id)}</Link>
                    <AsignarFinal materiaId={m.id} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      ) : cursando.length === 0 ? (
        <section className="panel vacio"><p>No tenés materias en curso.</p><Link href="/cuatrimestre" className="ui-link">Armá tu cuatrimestre</Link></section>
      ) : (
        <div className="notas-grilla">
          {cursando.map(m => {
            const parciales = (detalles[m.id]?.eventos ?? []).filter(e => e.tipo === 'parcial').sort((a, b) => a.fecha.localeCompare(b.fecha));
            const regla = reglas[m.id] ?? null;
            const resultado = textoResultado(notaNecesaria(regla, parciales.map(p => p.nota)), parciales.find(p => p.nota === null));
            return (
              <section key={m.id} className="panel nota-materia">
                <div className="panel-cabecera">
                  <Link href={`/materia/${m.id}`} className="nota-materia-nombre">{nombreDe(m.id)}</Link>
                  <button type="button" className="ui-link panel-accion" onClick={() => (editandoRegla === m.id ? setEditandoRegla(null) : abrirRegla(m.id))}>
                    {regla ? 'Editar regla' : 'Configurar regla'}
                  </button>
                </div>

                {editandoRegla === m.id && (
                  <div className="regla-form">
                    <span className="etiqueta">Promedio para promocionar</span>
                    <GradePicker value={borrador.promedio} desde={4} onChange={promedio => setBorrador({ ...borrador, promedio })} ariaLabel="Promedio para promocionar" />
                    <span className="etiqueta">Nota mínima en cada parcial</span>
                    <GradePicker value={borrador.minimoParcial} desde={4} onChange={minimoParcial => setBorrador({ ...borrador, minimoParcial })} ariaLabel="Nota mínima por parcial" />
                    <p className="vacio-sub">Fijate la regla real en el programa de la materia.</p>
                    <button type="button" className="boton" onClick={() => confirmarRegla(m.id)}>Guardar regla</button>
                  </div>
                )}

                {parciales.length === 0 ? (
                  <p className="vacio-sub">Sin parciales cargados.</p>
                ) : (
                  <ul className="nota-lista">
                    {parciales.map(p => {
                      const rendido = diasHasta(p.fecha, ahora) < 0;
                      return (
                        <li key={p.id}>
                          <div className="nota-fila">
                            <span>{p.nombre} <span className="md-tenue num">{formatearFechaCorta(p.fecha)}</span></span>
                            {p.nota !== null ? (
                              <button type="button" className="md-nota num" onClick={() => setNotaPara(notaPara === p.id ? null : p.id)}>{p.nota}</button>
                            ) : rendido ? (
                              <button type="button" className="ui-link" onClick={() => setNotaPara(notaPara === p.id ? null : p.id)}>Cargar nota</button>
                            ) : (
                              <span className="md-tenue">{ETIQUETA_TIPO[p.tipo]} pendiente</span>
                            )}
                          </div>
                          {notaPara === p.id && <GradePicker value={p.nota} onChange={n => cargarNota(p, n)} ariaLabel={`Nota de ${p.nombre}`} />}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {resultado ? (
                  <p className={`nota-resultado ${resultado.tono}`}>{resultado.texto}</p>
                ) : (
                  parciales.length > 0 && <p className="vacio-sub">Configurá la regla de promoción para ver qué nota necesitás.</p>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ProLock titulo="Recordatorios antes de cada examen" descripcion="Te avisamos por mail o notificación unos días antes." />
    </main>
  );
}
