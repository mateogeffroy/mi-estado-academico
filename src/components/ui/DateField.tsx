'use client';

import { useCallback, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';
import { fechaISO, parseFechaLocal } from '../../domain/services/agenda';
import { IconoAnterior, IconoSiguiente } from './IconoCerrar';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_CORTOS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

interface DateFieldProps {
  value: string; // YYYY-MM-DD o ''
  onChange: (v: string) => void;
  ariaLabel: string;
  min?: string;
}

export function formatearFechaCorta(iso: string): string {
  const d = parseFechaLocal(iso);
  return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
}

export default function DateField({ value, onChange, ariaLabel, min }: DateFieldProps) {
  const [abierto, setAbierto] = useState(false);
  const base = value ? parseFechaLocal(value) : new Date();
  const [mes, setMes] = useState({ y: base.getFullYear(), m: base.getMonth() });
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useDismiss(ref, cerrar, abierto);

  const hoy = fechaISO(new Date());
  const primero = new Date(mes.y, mes.m, 1);
  const offset = (primero.getDay() + 6) % 7; // lunes primero
  const diasEnMes = new Date(mes.y, mes.m + 1, 0).getDate();
  const celdas: (string | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: diasEnMes }, (_, i) => fechaISO(new Date(mes.y, mes.m, i + 1))),
  ];

  const cambiarMes = (delta: number) => {
    const d = new Date(mes.y, mes.m + delta, 1);
    setMes({ y: d.getFullYear(), m: d.getMonth() });
  };

  const abrir = () => {
    const d = value ? parseFechaLocal(value) : new Date();
    setMes({ y: d.getFullYear(), m: d.getMonth() });
    setAbierto(true);
  };

  return (
    <div ref={ref} className="ui-select">
      <button type="button" className="ui-field ui-select-trigger" aria-label={ariaLabel} aria-expanded={abierto} onClick={() => (abierto ? setAbierto(false) : abrir())}>
        <span className={value ? 'num' : 'ui-placeholder'}>{value ? formatearFechaCorta(value) : 'Elegí una fecha'}</span>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </button>
      {abierto && (
        <div className="ui-popover ui-calendario" role="dialog" aria-label={ariaLabel}>
          <div className="ui-cal-head">
            <button type="button" className="ui-icon-btn" aria-label="Mes anterior" onClick={() => cambiarMes(-1)}><IconoAnterior /></button>
            <span className="ui-cal-mes">{MESES[mes.m]} <span className="num">{mes.y}</span></span>
            <button type="button" className="ui-icon-btn" aria-label="Mes siguiente" onClick={() => cambiarMes(1)}><IconoSiguiente /></button>
          </div>
          <div className="ui-cal-grid">
            {DIAS_CORTOS.map((d, i) => <span key={i} className="ui-cal-dow">{d}</span>)}
            {celdas.map((iso, i) =>
              iso ? (
                <button
                  key={iso}
                  type="button"
                  disabled={!!min && iso < min}
                  aria-label={formatearFechaCorta(iso)}
                  aria-pressed={iso === value}
                  className={`ui-cal-dia num${iso === value ? ' elegido' : ''}${iso === hoy ? ' hoy' : ''}`}
                  onClick={() => { onChange(iso); setAbierto(false); }}
                >
                  {Number(iso.slice(8))}
                </button>
              ) : <span key={`v${i}`} />
            )}
          </div>
          <div className="ui-cal-pie">
            <button type="button" className="ui-link" onClick={() => { onChange(hoy); setAbierto(false); }}>Hoy</button>
          </div>
        </div>
      )}
    </div>
  );
}
