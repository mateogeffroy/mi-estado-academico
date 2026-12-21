'use client';

import { horasAnuales } from '../../domain/services/electivas';
import { useEffect, useState } from 'react';
import { usePlan } from '../../context/PlanContext';
import { dificultadRepository, eventosRepository } from '../../infrastructure/repositorios';
import { actualizarEvento, borrarEvento } from '../../application/useCases/gestionarEventos';
import { EstadoMateria, EventoAcademico, HorarioCustom } from '../../domain/entities/Progreso';
import { ETIQUETA_TIPO, esExamen } from '../../domain/services/eventos';
import { DIAS, nombreLimpio } from '../../domain/services/agenda';
import { diasHasta } from '../../domain/services/examenes';
import Select from '../ui/Select';
import { formatearFechaCorta } from '../ui/DateField';
import FormEvento from '../examenes/FormEvento';
import AsignarFinal from '../examenes/AsignarFinal';
import TimeField from '../ui/TimeField';
import GradePicker from '../ui/GradePicker';
import ConfirmModal from '../ConfirmModal';
import PanelLateral from './PanelLateral';
import IconoCerrar, { IconoLapiz, IconoMas, IconoSiguiente } from '../ui/IconoCerrar';
import { agruparComisiones, carreraPropia } from '../../domain/services/comisiones';
import DuracionTag from '../ui/DuracionTag';

const ETIQUETA_ESTADO: Record<EstadoMateria, string> = {
  aprobada: 'Aprobada', cursada: 'Cursada', cursando: 'Cursando', available: 'Disponible', disabled: 'Bloqueada',
};
const ETIQUETA_DURACION: Record<string, string> = { '1': '1º cuatrimestre', '2': '2º cuatrimestre', A: 'Anual' };

interface MateriaDetalleProps {
  id: string;
  variante: 'panel' | 'pagina';
}

export default function MateriaDetalle({ id, variante }: MateriaDetalleProps) {
  const { detalles, materias, actualizarDetalleMateria, careerData, careerId, user } = usePlan();
  const propia = carreraPropia(careerId); // null fuera de la UTN: sin agrupar
  const materia = careerData.getSubjectById(id);
  const detalle = detalles[id];
  const eventos = [...(detalle?.eventos ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''));
  const horariosCustom = detalle?.horariosCustom ?? [];

  const duracionInicial = materia?.duration === '1' || materia?.duration === 'C' ? '1º Cuatrimestre' : materia?.duration === '2' ? '2º Cuatrimestre' : 'Anual';
  const duracionFija = materia?.duration === '1' || materia?.duration === '2' || materia?.duration === 'A';
  const opcionesDuracion = materia?.duration === 'C' ? ['1º Cuatrimestre', '2º Cuatrimestre'] : ['Anual', '1º Cuatrimestre', '2º Cuatrimestre'];

  const [formEvento, setFormEvento] = useState(false);
  const [formHorario, setFormHorario] = useState(false);
  const [horario, setHorario] = useState({ dia: 'Lunes', inicio: '18:00', fin: '22:00', duracion: duracionInicial });
  const [errorHorario, setErrorHorario] = useState<string | null>(null);
  const [notaPara, setNotaPara] = useState<string | null>(null);
  const [editando, setEditando] = useState<EventoAcademico | null>(null);
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [borrar, setBorrar] = useState<{ tipo: 'evento' | 'horario'; id: string } | null>(null);
  const [dificultad, setDificultad] = useState<{ promedio: number; total: number } | null>(null);

  useEffect(() => {
    let vivo = true;
    dificultadRepository.obtenerEstadisticas(id).then(r => vivo && setDificultad(r)).catch(() => vivo && setDificultad({ promedio: 0, total: 0 }));
    return () => { vivo = false; };
  }, [id]);

  if (!materia) {
    return <div className="vacio md-vacio"><p>No encontramos esa materia en tu carrera.</p></div>;
  }

  const guardarEventos = (f: (lista: EventoAcademico[]) => EventoAcademico[]) => actualizarDetalleMateria(id, d => ({ ...d, eventos: f(d.eventos ?? []) }));

  const cargarNota = async (ev: EventoAcademico, nota: number) => {
    if (!user) return;
    await actualizarEvento(user.id, ev.id, { nota }, eventosRepository);
    guardarEventos(l => l.map(x => (x.id === ev.id ? { ...x, nota } : x)));
    setNotaPara(null);
  };

  const agregarHorario = (e: React.FormEvent) => {
    e.preventDefault();
    if (horario.fin <= horario.inicio) return setErrorHorario('La hora de fin tiene que ser posterior a la de inicio.');
    const nuevo: HorarioCustom = { id: crypto.randomUUID(), ...horario };
    actualizarDetalleMateria(id, d => ({ ...d, horariosCustom: [...(d.horariosCustom ?? []), nuevo] }));
    setErrorHorario(null);
    setFormHorario(false);
  };

  const confirmarBorrado = async () => {
    if (!borrar) return;
    const { tipo, id: idABorrar } = borrar;
    setBorrar(null);
    if (tipo === 'evento') {
      if (!user) return;
      await borrarEvento(user.id, idABorrar, eventosRepository);
      guardarEventos(l => l.filter(x => x.id !== idABorrar));
    } else {
      actualizarDetalleMateria(id, d => ({ ...d, horariosCustom: (d.horariosCustom ?? []).filter(h => h.id !== idABorrar) }));
    }
  };

  const estado = materias[id] ?? 'disabled';
  // Horas cátedra anuales, como las da la ordenanza del plan.
  const horasAnio = horasAnuales(materia.hours);

  return (
    <div className={`md md-${variante}`}>
      <header className="md-cabecera">
        <h1 className="md-titulo">{nombreLimpio(materia.name)}</h1>
        <div className="md-chips">
          <span className={`md-estado ${estado}`}>{ETIQUETA_ESTADO[estado]}</span>
          <span className="md-chip">{materia.level ? <>Nivel <strong className="num">{materia.level}</strong></> : <strong>Electiva</strong>}</span>
          {horasAnio !== null && <span className="md-chip"><strong className="num">{horasAnio}</strong> hs anuales</span>}
          <DuracionTag duration={materia.duration} />
          {dificultad && dificultad.total > 0 && (
            <span className="md-chip">Dificultad <strong className="num">{dificultad.promedio.toFixed(1)}</strong>/5 · {dificultad.total} {dificultad.total === 1 ? 'voto' : 'votos'}</span>
          )}
        </div>
      </header>

      <div className="md-columnas">
        <div className="md-columna">
          {estado === 'cursada' && (
            <section className="md-seccion" aria-labelledby={`md-final-${id}`}>
              <h2 id={`md-final-${id}`} className="etiqueta panel-titulo">Rendir el final</h2>
              <AsignarFinal materiaId={id} />
            </section>
          )}

          <section className="md-seccion" aria-labelledby={`md-eventos-${id}`}>
            <div className="panel-cabecera">
              <h2 id={`md-eventos-${id}`} className="etiqueta panel-titulo">Eventos</h2>
              <button type="button" className="ui-link" onClick={() => setFormEvento(true)}><IconoMas size={14} /> Agregar</button>
            </div>


            {eventos.length === 0 ? (
              <p className="vacio">Sin eventos cargados.</p>
            ) : (
              <ul className="md-eventos">
                {eventos.map(ev => {
                  const dias = diasHasta(ev.fecha, new Date());
                  const rendido = dias < 0 || (dias === 0 && !!ev.hora && ev.hora <= fechaHora());
                  return (
                    <li key={ev.id} className={`md-evento${dias < 0 ? ' pasado' : ''}`}>
                      <div className="md-evento-fila">
                        <span className="md-evento-texto">
                          <span className="md-evento-nombre">{ev.nombre}</span>
                          <span className="md-evento-meta">{ETIQUETA_TIPO[ev.tipo]} · <span className="num">{formatearFechaCorta(ev.fecha)}{ev.hora ? ` ${ev.hora}` : ''}</span></span>
                        </span>
                        {esExamen(ev.tipo) && rendido ? (
                          ev.nota !== null ? (
                            <button type="button" className="md-nota num" onClick={() => setNotaPara(notaPara === ev.id ? null : ev.id)} aria-label={`Nota ${ev.nota}, cambiar`}>{ev.nota}</button>
                          ) : (
                            <button type="button" className="ui-link" onClick={() => setNotaPara(notaPara === ev.id ? null : ev.id)}>Cargar nota</button>
                          )
                        ) : (
                          dias >= 0 && <span className={`md-dias num${dias <= 3 ? ' urgente' : ''}`}>{dias === 0 ? 'hoy' : `${dias}d`}</span>
                        )}
                        <button type="button" className="ui-icon-btn" aria-label={`Editar ${ev.nombre}`} onClick={() => setEditando(ev)}><IconoLapiz /></button>
                        <button type="button" className="ui-icon-btn" aria-label={`Borrar ${ev.nombre}`} onClick={() => setBorrar({ tipo: 'evento', id: ev.id })}><IconoCerrar size={16} /></button>
                      </div>
                      {notaPara === ev.id && (
                        <div className="md-nota-picker">
                          <GradePicker value={ev.nota} onChange={n => cargarNota(ev, n)} ariaLabel={`Nota de ${ev.nombre}`} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="md-columna">
          <section className="md-seccion" aria-labelledby={`md-horario-${id}`}>
            <h2 id={`md-horario-${id}`} className="etiqueta panel-titulo">Horario de cursada</h2>
            {materia.comisiones && materia.comisiones.length > 0 ? (
              <div className="md-comisiones" role="radiogroup" aria-label="Comisión">
                {agruparComisiones(materia.comisiones, propia).map((g, gi) => {
                  // La carrera propia (o todo, fuera de la UTN) a la vista; las demás plegadas,
                  // salvo la que tenga la comisión elegida.
                  const abierto = !propia || gi === 0 || abiertas.includes(g.carrera) || g.comisiones.some(c => c.id === detalle?.comision);
                  return (
                    <div key={g.carrera} className="md-comisiones-grupo">
                      {propia && gi > 0 && (
                        <button type="button" className="md-comisiones-toggle" aria-expanded={abierto}
                          onClick={() => setAbiertas(a => (a.includes(g.carrera) ? a.filter(x => x !== g.carrera) : [...a, g.carrera]))}>
                          <IconoSiguiente size={13} /> {g.carrera} <span className="md-tenue num">{g.comisiones.length}</span>
                        </button>
                      )}
                      {abierto && g.comisiones.map(c => {
                        const elegida = detalle?.comision === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={elegida}
                            className={`md-comision${elegida ? ' elegida' : ''}`}
                            onClick={() => actualizarDetalleMateria(id, d => ({ ...d, comision: c.id }))}
                          >
                            <span className="md-comision-cab">
                              <strong>Comisión {c.id}</strong>
                              <span className="md-tenue">{ETIQUETA_DURACION[c.duration ?? 'A'] ?? 'Anual'}</span>
                            </span>
                            {c.dias.map((d, i) => (
                              <span key={i} className="md-comision-dia"><span>{d.nombre}</span><span className="num">{d.inicio}–{d.fin}</span></span>
                            ))}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              <>
                <p className="md-tenue">Esta materia no tiene comisiones cargadas. Agregá tus días y horarios.</p>
                {horariosCustom.length > 0 && (
                  <ul className="md-eventos">
                    {horariosCustom.map(h => (
                      <li key={h.id} className="md-evento">
                        <div className="md-evento-fila">
                          <span className="md-evento-texto">
                            <span className="md-evento-nombre">{h.dia}</span>
                            <span className="md-evento-meta"><span className="num">{h.inicio}–{h.fin}</span> · {h.duracion || 'Anual'}</span>
                          </span>
                          <button type="button" className="ui-icon-btn" aria-label={`Eliminar horario ${h.dia} ${h.inicio}`} onClick={() => setBorrar({ tipo: 'horario', id: h.id })}><IconoCerrar size={16} /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {formHorario ? (
                  <form onSubmit={agregarHorario} className="md-form">
                    <div className="md-form-fila">
                      <Select ariaLabel="Día" value={horario.dia} options={DIAS.map(d => ({ value: d as string, label: d }))} onChange={dia => setHorario({ ...horario, dia })} />
                      <TimeField ariaLabel="Inicio" value={horario.inicio} onChange={inicio => { setHorario({ ...horario, inicio }); setErrorHorario(null); }} />
                      <TimeField ariaLabel="Fin" value={horario.fin} onChange={fin => { setHorario({ ...horario, fin }); setErrorHorario(null); }} />
                    </div>
                    {!duracionFija && (
                      <Select ariaLabel="Duración" value={horario.duracion} options={opcionesDuracion.map(o => ({ value: o, label: o }))} onChange={duracion => setHorario({ ...horario, duracion })} />
                    )}
                    {errorHorario && <p role="alert" className="ui-error">{errorHorario}</p>}
                    <div className="md-form-fila">
                      <button type="submit" className="boton">Agregar</button>
                      <button type="button" className="boton secundario" onClick={() => setFormHorario(false)}>Cancelar</button>
                    </div>
                  </form>
                ) : (
                  <button type="button" className="ui-link" onClick={() => setFormHorario(true)}><IconoMas size={14} /> Agregar bloque horario</button>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {(formEvento || editando) && (
        <PanelLateral ariaLabel={editando ? 'Editar evento' : 'Agregar evento'} onCerrar={() => { setFormEvento(false); setEditando(null); }}>
          <div className="md">
            <h2 className="md-titulo">{editando ? 'Editar evento' : 'Agregar evento'}</h2>
            <FormEvento key={editando?.id ?? 'nuevo'} materiaId={id} evento={editando ?? undefined} onListo={() => { setFormEvento(false); setEditando(null); }} />
          </div>
        </PanelLateral>
      )}

      <ConfirmModal
        isOpen={borrar !== null}
        title={borrar?.tipo === 'evento' ? 'Borrar evento' : 'Eliminar horario'}
        message={borrar?.tipo === 'evento' ? '¿Seguro que querés borrar este evento?' : '¿Seguro que querés eliminar este bloque horario?'}
        confirmText="Sí, borrar"
        isDanger
        onConfirm={confirmarBorrado}
        onCancel={() => setBorrar(null)}
      />
    </div>
  );
}

function fechaHora() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
