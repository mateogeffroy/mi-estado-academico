'use client';

import { useEffect, useMemo, useState } from 'react';
import { cargarIndice } from '../lib/catalogo/cliente';
import { buscarFacultades } from '../lib/catalogo/buscarFacultades';
import { Facultad, Indice } from '../lib/catalogo/tipos';

interface Props {
  valor: string;
  onElegir: (planId: string) => void;
  deshabilitados?: string[];
}

export const TEXTO_FALTA = '¿No está tu facultad o tu carrera? Pedila en Instagram, en @miestadoacademico.com.ar.';

// Buscar la facultad por nombre, sigla o apodo, y elegir una de sus carreras.
export default function BuscadorCarrera({ valor, onElegir, deshabilitados = [] }: Props) {
  const [indice, setIndice] = useState<Indice | null>(null);
  const [falla, setFalla] = useState(false);
  const [texto, setTexto] = useState('');
  const [facultad, setFacultad] = useState<Facultad | null>(null);

  const cargar = () => { setFalla(false); cargarIndice().then(setIndice, () => setFalla(true)); };
  useEffect(() => { cargarIndice().then(setIndice, () => setFalla(true)); }, []);

  const unis = useMemo(() => new Map(indice?.universidades.map(u => [u.id, u]) ?? []), [indice]);
  const resultados = useMemo(() => (indice ? buscarFacultades(texto, indice) : []), [indice, texto]);

  if (falla) return <p role="alert" className="ui-error">No se pudo cargar la lista de facultades. <button type="button" className="ui-link" onClick={cargar}>Reintentar</button></p>;
  if (!indice) return <p className="vacio-sub">Cargando facultades…</p>;

  if (facultad) {
    const carreras = indice.planes.filter(p => p.facultad_id === facultad.id);
    return (
      <div className="buscador-carrera">
        <div className="buscador-elegida">
          <span><strong>{facultad.nombre}</strong> <span className="md-tenue">{unis.get(facultad.universidad_id)?.sigla}</span></span>
          <button type="button" className="ui-link" onClick={() => { setFacultad(null); onElegir(''); }}>Cambiar facultad</button>
        </div>
        <ul className="buscador-lista" role="radiogroup" aria-label="Carrera">
          {carreras.map(p => {
            const ya = deshabilitados.includes(p.id);
            return (
              <li key={p.id}>
                <button type="button" role="radio" aria-checked={valor === p.id} disabled={ya} className={valor === p.id ? 'elegida' : ''} onClick={() => onElegir(p.id)}>
                  {p.nombre}{p.anio_plan ? <span className="md-tenue"> · Plan {p.anio_plan}</span> : null}{ya && <span className="md-tenue"> (ya inscripto)</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {!carreras.length && <p className="vacio-sub">{TEXTO_FALTA}</p>}
      </div>
    );
  }

  return (
    <div className="buscador-carrera">
      <input className="ui-field" type="search" aria-label="Buscá tu facultad" placeholder="Buscá tu facultad: UTN La Plata, Informática UNLP…" value={texto} onChange={e => setTexto(e.target.value)} autoComplete="off" />
      <ul className="buscador-lista" aria-label="Facultades">
        {resultados.map(f => (
          <li key={f.id}>
            <button type="button" onClick={() => setFacultad(f)}>
              {f.nombre} <span className="md-tenue">{unis.get(f.universidad_id)?.sigla}{f.ciudad ? ` · ${f.ciudad}` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      {!resultados.length && <p className="vacio-sub">{TEXTO_FALTA}</p>}
    </div>
  );
}
