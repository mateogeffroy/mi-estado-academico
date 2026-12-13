'use client';

import { useState, useEffect } from 'react';
import PanelLateral from './materia/PanelLateral';
import GradePicker from './ui/GradePicker';
import Select from './ui/Select';

interface GradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (nota: number, dificultad: number | null, anio: number | null) => void;
  materiaName: string;
  initialNota?: number | null;
  initialDificultad?: number | null;
  initialAnio?: number | null;
}

// Años para elegir: del actual hacia atrás.
const ANIOS = Array.from({ length: 15 }, (_, i) => new Date().getFullYear() - i);

export default function GradeModal({ isOpen, onClose, onSubmit, materiaName, initialNota, initialDificultad, initialAnio }: GradeModalProps) {
  const [nota, setNota] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dificultad, setDificultad] = useState<number | null>(null);
  const [anio, setAnio] = useState<number | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  // Cargamos los datos previos si existen, o limpiamos si es una materia nueva
  useEffect(() => {
    if (isOpen) {
      setNota(initialNota ?? null);
      setError(null);
      setDificultad(initialDificultad || null);
      setAnio(initialAnio ?? new Date().getFullYear());
      setHoveredStar(null);
    }
  }, [isOpen, initialNota, initialDificultad, initialAnio]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nota === null) {
      setError('Elegí la nota final.');
      return;
    }
    onSubmit(nota, dificultad, anio);
    onClose();
  };

  const textosDificultad = ['Sencilla', 'Fácil', 'Intermedia', 'Difícil', 'Compleja'];
  const valorActual = hoveredStar || dificultad;

  if (!isOpen) return null;

  return (
    <PanelLateral ariaLabel={`Cargar nota de ${materiaName}`} onCerrar={onClose}>
      <form className="md" onSubmit={handleSubmit}>
        <div className="md-cabecera">
          <h2 className="md-titulo">Nota final</h2>
          <p className="pantalla-sub">{materiaName}</p>
        </div>
        <div className="campo">
          <span className="etiqueta">Nota</span>
          <GradePicker value={nota} onChange={n => { setNota(n); setError(null); }} ariaLabel="Nota final" />
          {error && <p role="alert" className="ui-error">{error}</p>}
        </div>
        <div className="campo">
          <span className="etiqueta">Año en que la aprobaste</span>
          <Select ariaLabel="Año en que la aprobaste" value={anio === null ? null : String(anio)} options={ANIOS.map(a => ({ value: String(a), label: String(a) }))} onChange={v => setAnio(Number(v))} />
        </div>
        <div className="campo">
          <span className="etiqueta">¿Qué tan difícil te pareció? (opcional)</span>
          <span className="nota-estrellas" onMouseLeave={() => setHoveredStar(null)}>
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                aria-label={textosDificultad[star - 1]}
                aria-pressed={dificultad === star}
                className={valorActual !== null && valorActual >= star ? 'activa' : ''}
                onClick={() => setDificultad(dificultad === star ? null : star)}
                onMouseEnter={() => setHoveredStar(star)}
              >
                <svg width="26" height="26" viewBox="0 0 24 24" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>
              </button>
            ))}
            <span className="campo-ayuda">{valorActual ? textosDificultad[valorActual - 1] : ''}</span>
          </span>
        </div>
        <div className="md-acciones">
          <button type="button" className="boton secundario" onClick={onClose}>Cancelar</button>
          <button type="submit" className="boton">Guardar</button>
        </div>
      </form>
    </PanelLateral>
  );
}
