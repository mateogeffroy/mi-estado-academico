'use client';

import { useState } from 'react';
import { usePlan } from '../../context/PlanContext';
import { eventosRepository } from '../../infrastructure/repositorios';
import { actualizarEvento, agregarEvento, borrarEvento } from '../../application/useCases/gestionarEventos';
import { getInhabiles } from '../../lib/data/calendario';
import { mesasDeFinal } from '../../domain/services/finales';
import { fechaISO, parseFechaLocal } from '../../domain/services/agenda';
import { diasHasta } from '../../domain/services/examenes';
import Select from '../ui/Select';
import DateField, { formatearFechaCorta } from '../ui/DateField';
import IconoCerrar, { IconoCheck } from '../ui/IconoCerrar';
import ConfirmModal from '../ConfirmModal';

const OTRA = 'otra';

// Fecha de final para una materia cursada: se elige una mesa del
// calendario académico (o cualquier fecha) y queda como evento "final",
// así aparece en la cuenta regresiva y en Exámenes.
export default function AsignarFinal({ materiaId }: { materiaId: string }) {
  const { detalles, careerId, user, actualizarDetalleMateria } = usePlan();
  const hoy = new Date();
  const anotado = (detalles[materiaId]?.eventos ?? [])
    .filter(e => e.tipo === 'final' && diasHasta(e.fecha, hoy) >= 0)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const mesas = mesasDeFinal(getInhabiles(careerId), hoy);

  const [editando, setEditando] = useState(false);
  const [eleccion, setEleccion] = useState<string | null>(mesas[0]?.fecha ?? OTRA);
  const [otra, setOtra] = useState(fechaISO(hoy));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [desanotar, setDesanotar] = useState(false);

  if (anotado && !editando) {
    const dias = diasHasta(anotado.fecha, hoy);
    const fechaLarga = parseFechaLocal(anotado.fecha).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
    return (
      <div className="af af-anotado">
        <span className="af-check" aria-hidden="true"><IconoCheck /></span>
        <span className="af-detalle">
          <span className="af-fecha">{fechaLarga}{anotado.hora && <>, <span className="num">{anotado.hora}</span> h</>}</span>
          <span className="af-cuenta">{dias === 0 ? 'Es hoy' : `Faltan ${dias} ${dias === 1 ? 'día' : 'días'}`}</span>
        </span>
        <button type="button" className="boton secundario" onClick={() => { setEleccion(anotado.fecha); setEditando(true); }}>Cambiar</button>
        <button type="button" className="ui-icon-btn" aria-label="Desanotarme del final" onClick={() => setDesanotar(true)}><IconoCerrar size={16} /></button>
        <ConfirmModal
          isOpen={desanotar}
          title="Desanotarte del final"
          message={`¿Seguro? Se borra el final del ${fechaLarga} y deja de aparecer en Eventos.`}
          confirmText="Sí, desanotarme"
          isDanger
          onConfirm={async () => {
            setDesanotar(false);
            if (!user) return;
            await borrarEvento(user.id, anotado.id, eventosRepository);
            await actualizarDetalleMateria(materiaId, d => ({ ...d, eventos: (d.eventos ?? []).filter(e => e.id !== anotado.id) }));
          }}
          onCancel={() => setDesanotar(false)}
        />
      </div>
    );
  }

  const opciones = [
    ...mesas.map(m => ({ value: m.fecha, label: `${m.turno} · ${formatearFechaCorta(m.fecha)}` })),
    ...(eleccion && eleccion !== OTRA && !mesas.some(m => m.fecha === eleccion) ? [{ value: eleccion, label: formatearFechaCorta(eleccion) }] : []),
    { value: OTRA, label: 'Otra fecha…' },
  ];

  const guardar = async () => {
    if (!user) return;
    const fecha = eleccion === OTRA || !eleccion ? otra : eleccion;
    if (!fecha) return setError('Elegí la fecha.');
    setGuardando(true);
    setError(null);
    try {
      if (anotado) {
        await actualizarEvento(user.id, anotado.id, { fecha }, eventosRepository);
        await actualizarDetalleMateria(materiaId, d => ({ ...d, eventos: (d.eventos ?? []).map(e => (e.id === anotado.id ? { ...e, fecha } : e)) }));
      } else {
        const creado = await agregarEvento(user.id, { materiaId, nombre: 'Final', tipo: 'final', fecha, hora: null, nota: null }, eventosRepository);
        await actualizarDetalleMateria(materiaId, d => ({ ...d, eventos: [...(d.eventos ?? []), creado] }));
      }
      setEditando(false);
    } catch {
      setError('No pudimos guardarlo. Probá de nuevo en un momento.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="af af-form">
      <Select ariaLabel="Mesa de final" value={eleccion} options={opciones} onChange={setEleccion} />
      {eleccion === OTRA && <DateField ariaLabel="Fecha del final" value={otra} onChange={setOtra} min={fechaISO(hoy)} />}
      <button type="button" className="boton" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : anotado ? 'Guardar' : 'Anotarme'}</button>
      {anotado && <button type="button" className="ui-link" onClick={() => setEditando(false)}>Cancelar</button>}
      {error && <p role="alert" className="ui-error">{error}</p>}
    </div>
  );
}
