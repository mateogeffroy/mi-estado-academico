'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';

interface TimeFieldProps {
  value: string; // HH:MM o ''
  onChange: (v: string) => void;
  ariaLabel: string;
  paso?: number; // minutos
  placeholder?: string;
}

const HORAS = Array.from({ length: 17 }, (_, i) => String(i + 7).padStart(2, '0')); // 07–23

export default function TimeField({ value, onChange, ariaLabel, paso = 15, placeholder = '--:--' }: TimeFieldProps) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const colHoras = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useDismiss(ref, cerrar, abierto);

  const [h, m] = value ? value.split(':') : ['', ''];
  const minutos = Array.from({ length: Math.ceil(60 / paso) }, (_, i) => String(i * paso).padStart(2, '0'));

  useEffect(() => {
    if (abierto) colHoras.current?.querySelector('.elegido')?.scrollIntoView({ block: 'center' });
  }, [abierto]);

  return (
    <div ref={ref} className="ui-select">
      <button type="button" className="ui-field ui-select-trigger" aria-label={ariaLabel} aria-expanded={abierto} onClick={() => setAbierto(a => !a)}>
        <span className={value ? 'num' : 'ui-placeholder num'}>{value || placeholder}</span>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </button>
      {abierto && (
        <div className="ui-popover ui-reloj" role="dialog" aria-label={ariaLabel}>
          <div className="ui-reloj-col" ref={colHoras} aria-label="Hora">
            {HORAS.map(x => (
              <button key={x} type="button" className={`ui-reloj-item num${x === h ? ' elegido' : ''}`} onClick={() => onChange(`${x}:${m || '00'}`)}>{x}</button>
            ))}
          </div>
          <div className="ui-reloj-col" aria-label="Minutos">
            {minutos.map(x => (
              <button key={x} type="button" className={`ui-reloj-item num${x === m ? ' elegido' : ''}`} onClick={() => { onChange(`${h || '08'}:${x}`); setAbierto(false); }}>{x}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
