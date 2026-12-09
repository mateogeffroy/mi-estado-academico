'use client';

import { useState } from 'react';
import { usePlan } from '../../context/PlanContext';
import { eventosRepository } from '../../infrastructure/repositorios';
import { agregarEvento } from '../../application/useCases/gestionarEventos';
import { TipoEvento } from '../../domain/entities/Progreso';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';
import { fechaISO } from '../../domain/services/agenda';
import Select, { OpcionSelect } from '../ui/Select';
import DateField from '../ui/DateField';
import TimeField from '../ui/TimeField';

const TIPOS = (Object.keys(ETIQUETA_TIPO) as TipoEvento[]).map(t => ({ value: t, label: ETIQUETA_TIPO[t] }));

interface FormEventoProps {
  materiaId?: string; // fijo (panel de materia); si falta, se elige de `materias`
  materias?: OpcionSelect<string>[];
  tipoInicial?: TipoEvento;
  onListo: () => void;
}

// Alta de examen/entrega. Lo usan el detalle de materia y la pantalla Exámenes.
export default function FormEvento({ materiaId, materias = [], tipoInicial = 'parcial', onListo }: FormEventoProps) {
  const { detalles, actualizarDetalleMateria, user } = usePlan();
  const [materia, setMateria] = useState<string | null>(materiaId ?? null);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoEvento>(tipoInicial);
  const [fecha, setFecha] = useState(fechaISO(new Date()));
  const [hora, setHora] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!materia) return setError('Elegí la materia.');
    if (!nombre.trim()) return setError('Ponele un nombre, por ejemplo "1er parcial".');
    if (!fecha) return setError('Elegí la fecha.');
    setGuardando(true);
    try {
      const creado = await agregarEvento(user.id, { materiaId: materia, nombre: nombre.trim(), tipo, fecha, hora: hora || null, nota: null }, eventosRepository);
      const detalle = detalles[materia];
      await actualizarDetalleMateria(materia, { ...detalle, eventos: [...(detalle?.eventos ?? []), creado] });
      onListo();
    } catch {
      setError('No pudimos guardarlo. Probá de nuevo en un momento.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="md-form">
      {!materiaId && <Select ariaLabel="Materia" placeholder="Elegí la materia" value={materia} options={materias} onChange={setMateria} />}
      <input className="ui-field" placeholder="Nombre, ej: 1er parcial" value={nombre} onChange={e => { setNombre(e.target.value); setError(null); }} aria-label="Nombre" />
      <div className="md-form-fila">
        <Select ariaLabel="Tipo" value={tipo} options={TIPOS} onChange={setTipo} />
        <DateField ariaLabel="Fecha" value={fecha} onChange={setFecha} />
        <TimeField ariaLabel="Hora (opcional)" value={hora} onChange={setHora} placeholder="Hora" />
      </div>
      {error && <p role="alert" className="ui-error">{error}</p>}
      <button type="submit" className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
    </form>
  );
}
