'use client';

import Link from 'next/link';
import { ExamenProximo, tiempoRestante } from '../../domain/services/examenes';
import { useAhora } from '../../context/useCursada';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';
import { IconoMas } from '../ui/IconoCerrar';

export function textoDias(dias: number): { numero: string; unidad: string } {
  if (dias === 0) return { numero: 'Hoy', unidad: '' };
  if (dias === 1) return { numero: '1', unidad: 'día' };
  return { numero: String(dias), unidad: 'días' };
}

interface CuentaRegresivaProps {
  examenes: ExamenProximo[];
  limite?: number;
  // Exacta: horas, minutos y segundos hasta la hora del examen; sin hora, el día.
  exacta?: boolean;
  // En la pantalla de Eventos el vacío abre el form en vez de navegar.
  onAgregar?: () => void;
}

export default function CuentaRegresiva({ examenes, limite = 3, exacta = false, onAgregar }: CuentaRegresivaProps) {
  const ahora = useAhora(exacta ? 1000 : 60_000);
  if (examenes.length === 0) {
    return (
      <div className="vacio">
        <p>No tenés eventos cargados.</p>
        {onAgregar
          ? <button type="button" className="boton secundario" onClick={onAgregar}><IconoMas /> Agregar un evento</button>
          : <Link href="/eventos" className="boton secundario"><IconoMas /> Agregar un evento</Link>}
      </div>
    );
  }

  return (
    <ul className="cuenta">
      {examenes.slice(0, limite).map(({ evento, materia, dias }) => {
        const t = textoDias(dias);
        const exacto = exacta ? tiempoRestante(evento.fecha, evento.hora, ahora) : null;
        return (
          <li key={evento.id}>
            <Link href={`/materia/${evento.materiaId}`} className="cuenta-item">
              <span className="cuenta-texto">
                <span className="cuenta-materia">{materia}</span>
                <span className="cuenta-tipo">{ETIQUETA_TIPO[evento.tipo]}{evento.nombre ? ` · ${evento.nombre}` : ''}</span>
              </span>
              <span className={`cuenta-dias num${dias <= 3 ? ' urgente' : ''}`}>
                {exacto ?? <>{t.numero}{t.unidad && <small>{t.unidad}</small>}</>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
