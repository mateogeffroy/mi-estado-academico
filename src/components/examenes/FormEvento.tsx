'use client';

import { useState } from 'react';
import { usePlan } from '../../context/PlanContext';
import { useCursada } from '../../context/useCursada';
import { eventosRepository } from '../../infrastructure/repositorios';
import { agregarEvento } from '../../application/useCases/gestionarEventos';
import { TipoEvento } from '../../domain/entities/Progreso';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';
import { diaDeLaSemana, fechaISO, parseFechaLocal } from '../../domain/services/agenda';
import { getCuatrimestreActual } from '../../lib/data/calendario';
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
// Sin hora, toma la de la clase de esa materia ese día, si cursa ese día.
export default function FormEvento({ materiaId, materias = [], tipoInicial = 'parcial', onListo }: FormEventoProps) {
  const { actualizarDetalleMateria, user } = usePlan();
  const [materia, setMateria] = useState<string | null>(materiaId ?? null);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState<TipoEvento>(tipoInicial);
  const [fecha, setFecha] = useState(fechaISO(new Date()));
  const [hora, setHora] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const dia = fecha ? parseFechaLocal(fecha) : new Date();
  const { horario } = useCursada(getCuatrimestreActual(dia));
  const horaDeClase = horario[diaDeLaSemana(dia)].find(b => b.materiaId === materia)?.inicio ?? null;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!materia) return setError('Elegí la materia.');
    if (!nombre.trim()) return setError('Ponele un nombre, por ejemplo "1er parcial".');
    if (!fecha) return setError('Elegí la fecha.');
    setGuardando(true);
    try {
      const creado = await agregarEvento(user.id, { materiaId: materia, nombre: nombre.trim(), tipo, fecha, hora: hora || horaDeClase, nota: null }, eventosRepository);
      await actualizarDetalleMateria(materia, d => ({ ...d, eventos: [...(d.eventos ?? []), creado] }));
      onListo();
    } catch {
      setError('No pudimos guardarlo. Probá de nuevo en un momento.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="md-form">
      {!materiaId && (
        <div className="campo">
          <span className="etiqueta">Materia</span>
          <Select ariaLabel="Materia" placeholder="Elegí la materia" value={materia} options={materias} onChange={setMateria} />
        </div>
      )}
      <div className="campo">
        <span className="etiqueta">Nombre</span>
        <input className="ui-field" placeholder="Ej: 1er parcial" value={nombre} onChange={e => { setNombre(e.target.value); setError(null); }} />
      </div>
      <div className="md-form-fila">
        <div className="campo">
          <span className="etiqueta">Tipo</span>
          <Select ariaLabel="Tipo" value={tipo} options={TIPOS} onChange={setTipo} />
        </div>
        <div className="campo">
          <span className="etiqueta">Fecha</span>
          <DateField ariaLabel="Fecha" value={fecha} onChange={setFecha} />
        </div>
      </div>
      <div className="campo">
        <span className="etiqueta">Hora (opcional)</span>
        <TimeField ariaLabel="Hora (opcional)" value={hora} onChange={setHora} />
        <span className="campo-ayuda">
          {hora ? <button type="button" className="ui-link" onClick={() => setHora('')}>Quitar la hora</button>
            : horaDeClase ? <>Si la dejás vacía, queda a las <span className="num">{horaDeClase}</span>, la hora de tu clase de ese día.</>
            : materia ? 'Ese día no tenés clase de esta materia: sin hora, queda sin horario.' : 'Si la dejás vacía, se usa la hora de tu clase de ese día.'}
        </span>
      </div>
      {error && <p role="alert" className="ui-error">{error}</p>}
      <button type="submit" className="boton" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
    </form>
  );
}
