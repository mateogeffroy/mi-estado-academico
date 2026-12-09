'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlan } from '../../context/PlanContext';
import { dificultadRepository, eventosRepository } from '../../infrastructure/repositorios';
import { actualizarEvento, agregarEvento, borrarEvento } from '../../application/useCases/gestionarEventos';
import { EstadoMateria, EventoAcademico, HorarioCustom, TipoEvento } from '../../domain/entities/Progreso';
import { ETIQUETA_TIPO, esExamen } from '../../domain/services/eventos';
import { DIAS, fechaISO, nombreLimpio } from '../../domain/services/agenda';
import { diasHasta } from '../../domain/services/examenes';
import Select from '../ui/Select';
import DateField, { formatearFechaCorta } from '../ui/DateField';
import TimeField from '../ui/TimeField';
import GradePicker from '../ui/GradePicker';
import ConfirmModal from '../ConfirmModal';

const ETIQUETA_ESTADO: Record<EstadoMateria, string> = {
  aprobada: 'Aprobada', cursada: 'Cursada', cursando: 'Cursando', available: 'Disponible', disabled: 'Bloqueada',
};
const ETIQUETA_DURACION: Record<string, string> = { '1': '1º cuatrimestre', '2': '2º cuatrimestre', A: 'Anual' };
const TIPOS = (Object.keys(ETIQUETA_TIPO) as TipoEvento[]).map(t => ({ value: t, label: ETIQUETA_TIPO[t] }));

interface MateriaDetalleProps {
  id: string;
  variante: 'panel' | 'pagina';
}

export default function MateriaDetalle({ id, variante }: MateriaDetalleProps) {
  const { detalles, materias, actualizarDetalleMateria, careerData, user } = usePlan();
  const materia = careerData.getSubjectById(id);
  const hoy = fechaISO(new Date());
  const detalle = detalles[id];
  const eventos = [...(detalle?.eventos ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''));
  const horariosCustom = detalle?.horariosCustom ?? [];

  const duracionInicial = materia?.duration === '1' || materia?.duration === 'C' ? '1º Cuatrimestre' : materia?.duration === '2' ? '2º Cuatrimestre' : 'Anual';
  const duracionFija = materia?.duration === '1' || materia?.duration === '2' || materia?.duration === 'A';
  const opcionesDuracion = materia?.duration === 'C' ? ['1º Cuatrimestre', '2º Cuatrimestre'] : ['Anual', '1º Cuatrimestre', '2º Cuatrimestre'];

  const [formEvento, setFormEvento] = useState(false);
  const [evento, setEvento] = useState<{ nombre: string; tipo: TipoEvento; fecha: string; hora: string }>({ nombre: '', tipo: 'parcial', fecha: hoy, hora: '' });
  const [errorEvento, setErrorEvento] = useState<string | null>(null);
  const [formHorario, setFormHorario] = useState(false);
  const [horario, setHorario] = useState({ dia: 'Lunes', inicio: '18:00', fin: '22:00', duracion: duracionInicial });
  const [errorHorario, setErrorHorario] = useState<string | null>(null);
  const [notaPara, setNotaPara] = useState<string | null>(null);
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

  const guardarEventos = (lista: EventoAcademico[]) => actualizarDetalleMateria(id, { ...detalle, eventos: lista });

  const agregarElEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!evento.nombre.trim()) return setErrorEvento('Ponele un nombre, por ejemplo "1er parcial".');
    if (!evento.fecha) return setErrorEvento('Elegí la fecha.');
    const creado = await agregarEvento(user.id, { materiaId: id, nombre: evento.nombre.trim(), tipo: evento.tipo, fecha: evento.fecha, hora: evento.hora || null, nota: null }, eventosRepository);
    guardarEventos([...(detalle?.eventos ?? []), creado]);
    setEvento({ nombre: '', tipo: 'parcial', fecha: hoy, hora: '' });
    setErrorEvento(null);
    setFormEvento(false);
  };

  const cargarNota = async (ev: EventoAcademico, nota: number) => {
    if (!user) return;
    await actualizarEvento(user.id, ev.id, { nota }, eventosRepository);
    guardarEventos((detalle?.eventos ?? []).map(x => (x.id === ev.id ? { ...x, nota } : x)));
    setNotaPara(null);
  };

  const agregarHorario = (e: React.FormEvent) => {
    e.preventDefault();
    if (horario.fin <= horario.inicio) return setErrorHorario('La hora de fin tiene que ser posterior a la de inicio.');
    const nuevos: HorarioCustom[] = [...horariosCustom, { id: crypto.randomUUID(), ...horario }];
    actualizarDetalleMateria(id, { ...detalle, horariosCustom: nuevos });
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
      guardarEventos((detalle?.eventos ?? []).filter(x => x.id !== idABorrar));
    } else {
      actualizarDetalleMateria(id, { ...detalle, horariosCustom: horariosCustom.filter(h => h.id !== idABorrar) });
    }
  };

  const estado = materias[id] ?? 'disabled';

  return (
    <div className={`md md-${variante}`}>
      <header className="md-cabecera">
        <span className={`md-estado ${estado}`}>{ETIQUETA_ESTADO[estado]}</span>
        <h1 className="md-titulo">{nombreLimpio(materia.name)}</h1>
        <p className="md-meta">
          {materia.level ? <>Nivel <span className="num">{materia.level}</span></> : 'Electiva'}
          {materia.hours && <> · <span className="num">{materia.hours}</span> h</>}
          {dificultad && dificultad.total > 0 && (
            <> · Dificultad <span className="num">{dificultad.promedio.toFixed(1)}</span>/5 <span className="md-tenue">({dificultad.total} {dificultad.total === 1 ? 'voto' : 'votos'})</span></>
          )}
        </p>
      </header>

      <section className="md-seccion" aria-labelledby={`md-eventos-${id}`}>
        <div className="panel-cabecera">
          <h2 id={`md-eventos-${id}`} className="etiqueta panel-titulo">Exámenes y entregas</h2>
          <button type="button" className="ui-link" onClick={() => setFormEvento(f => !f)}>{formEvento ? 'Cancelar' : '+ Agregar'}</button>
        </div>

        <AnimatePresence initial={false}>
          {formEvento && (
            <motion.form
              onSubmit={agregarElEvento}
              className="md-form"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <input className="ui-field" placeholder="Nombre, ej: 1er parcial" value={evento.nombre} onChange={e => setEvento({ ...evento, nombre: e.target.value })} aria-label="Nombre del evento" />
              <div className="md-form-fila">
                <Select ariaLabel="Tipo" value={evento.tipo} options={TIPOS} onChange={tipo => setEvento({ ...evento, tipo })} />
                <DateField ariaLabel="Fecha" value={evento.fecha} onChange={fecha => setEvento({ ...evento, fecha })} />
                <TimeField ariaLabel="Hora (opcional)" value={evento.hora} onChange={hora => setEvento({ ...evento, hora })} placeholder="Hora" />
              </div>
              {errorEvento && <p role="alert" className="ui-error">{errorEvento}</p>}
              <button type="submit" className="boton">Guardar</button>
            </motion.form>
          )}
        </AnimatePresence>

        {eventos.length === 0 ? (
          <p className="vacio">Sin exámenes ni entregas cargados.</p>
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
                    <button type="button" className="ui-icon-btn" aria-label={`Borrar ${ev.nombre}`} onClick={() => setBorrar({ tipo: 'evento', id: ev.id })}>×</button>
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

      <section className="md-seccion" aria-labelledby={`md-horario-${id}`}>
        <h2 id={`md-horario-${id}`} className="etiqueta panel-titulo">Horario de cursada</h2>
        {materia.comisiones && materia.comisiones.length > 0 ? (
          <div className="md-comisiones" role="radiogroup" aria-label="Comisión">
            {materia.comisiones.map(c => {
              const elegida = detalle?.comision === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={elegida}
                  className={`md-comision${elegida ? ' elegida' : ''}`}
                  onClick={() => actualizarDetalleMateria(id, { ...detalle, comision: c.id })}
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
                      <button type="button" className="ui-icon-btn" aria-label={`Eliminar horario ${h.dia} ${h.inicio}`} onClick={() => setBorrar({ tipo: 'horario', id: h.id })}>×</button>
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
              <button type="button" className="ui-link" onClick={() => setFormHorario(true)}>+ Agregar bloque horario</button>
            )}
          </>
        )}
      </section>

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
