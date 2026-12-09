'use client';

import { useCallback, useId, useRef, useState } from 'react';
import { useDismiss } from './useDismiss';

export interface OpcionSelect<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  value: T | null;
  options: OpcionSelect<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}

export default function Select<T extends string>({ value, options, onChange, placeholder = 'Elegí una opción', ariaLabel, className = '' }: SelectProps<T>) {
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const cerrar = useCallback(() => setAbierto(false), []);
  useDismiss(ref, cerrar, abierto);

  const actual = options.find(o => o.value === value);
  const habilitadas = options.map((o, i) => (o.disabled ? -1 : i)).filter(i => i >= 0);

  const abrir = () => {
    const i = options.findIndex(o => o.value === value);
    setActivo(i >= 0 ? i : habilitadas[0] ?? 0);
    setAbierto(true);
  };

  const elegir = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.value);
    setAbierto(false);
  };

  const mover = (delta: number) => {
    const pos = habilitadas.indexOf(activo);
    const sig = habilitadas[(pos + delta + habilitadas.length) % habilitadas.length];
    if (sig !== undefined) setActivo(sig);
  };

  const alTecla = (e: React.KeyboardEvent) => {
    if (!abierto) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); abrir(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); mover(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(activo); }
    else if (e.key === 'Tab') setAbierto(false);
  };

  return (
    <div ref={ref} className={`ui-select ${className}`}>
      <button
        type="button"
        className="ui-field ui-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={id}
        aria-label={ariaLabel}
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        onKeyDown={alTecla}
      >
        <span className={actual ? '' : 'ui-placeholder'}>{actual?.label ?? placeholder}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`ui-chevron${abierto ? ' abierto' : ''}`}>
          <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {abierto && (
        <ul id={id} role="listbox" aria-label={ariaLabel} className="ui-popover ui-listbox">
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              className={`ui-option${i === activo ? ' activo' : ''}${o.value === value ? ' elegido' : ''}${o.disabled ? ' deshabilitado' : ''}`}
              onMouseEnter={() => !o.disabled && setActivo(i)}
              onMouseDown={e => e.preventDefault()}
              onClick={() => elegir(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
