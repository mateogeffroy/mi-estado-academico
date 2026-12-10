'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Modal from '../Modal';
import { usePlan } from '../../context/PlanContext';
import { useCursada } from '../../context/useCursada';
import { buscar, ItemBusqueda } from '../../domain/services/buscador';
import { proximosExamenes } from '../../domain/services/examenes';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';
import { nombreLimpio } from '../../domain/services/agenda';
import { ICONOS, SECCIONES } from './navegacion';

const ETIQUETA_GRUPO: Record<ItemBusqueda['tipo'], string> = { seccion: 'Sección', materia: 'Materia', examen: 'Examen' };

export function useAtajoBuscar(abrir: () => void) {
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        abrir();
      }
    };
    document.addEventListener('keydown', alTecla);
    return () => document.removeEventListener('keydown', alTecla);
  }, [abrir]);
}

export default function Buscador({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const router = useRouter();
  const { careerData } = usePlan();
  const { eventos, nombreDe } = useCursada();
  const [q, setQ] = useState('');
  const [activo, setActivo] = useState(0);

  const todos = useMemo<ItemBusqueda[]>(() => [
    ...SECCIONES.map(s => ({ id: s.href, tipo: 'seccion' as const, titulo: s.label, href: s.href })),
    ...careerData.ALL.filter(m => !m.isElectivePlaceholder).map(m => ({
      id: m.id, tipo: 'materia' as const, titulo: nombreLimpio(m.name), detalle: m.level ? `Nivel ${m.level}` : 'Electiva', href: `/materia/${m.id}`,
    })),
    ...proximosExamenes(eventos, nombreDe, new Date()).map(e => ({
      id: e.evento.id, tipo: 'examen' as const, titulo: `${ETIQUETA_TIPO[e.evento.tipo]} ${e.materia}`,
      detalle: e.dias === 0 ? 'hoy' : `en ${e.dias} días`, href: `/materia/${e.evento.materiaId}`,
    })),
  ], [careerData.ALL, eventos, nombreDe]);

  const resultados = q.trim() ? buscar(q, todos) : todos.filter(i => i.tipo === 'seccion');

  // Se limpia al cerrar (y no al abrir con un efecto) para que la próxima
  // vez arranque vacío.
  const cerrar = () => {
    setQ('');
    setActivo(0);
    onCerrar();
  };

  const ir = (item: ItemBusqueda | undefined) => {
    if (!item) return;
    cerrar();
    router.push(item.href);
  };

  return (
    <Modal isOpen={abierto} onClose={cerrar} overlayClassName="buscador-fondo" className="buscador" ariaLabel="Buscar">
      <div className="buscador-campo">
        {ICONOS.buscar}
        <input
          autoFocus
          value={q}
          placeholder="Buscá una materia, un examen o una sección"
          aria-label="Buscar"
          role="combobox"
          aria-expanded="true"
          aria-controls="buscador-resultados"
          aria-activedescendant={resultados[activo] ? `res-${activo}` : undefined}
          onChange={e => { setQ(e.target.value); setActivo(0); }}
          onKeyDown={e => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(a => Math.min(a + 1, resultados.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(a => Math.max(a - 1, 0)); }
            if (e.key === 'Enter') { e.preventDefault(); ir(resultados[activo]); }
          }}
        />
        <kbd className="num">Esc</kbd>
      </div>
      <ul id="buscador-resultados" role="listbox" className="buscador-lista">
        {resultados.length === 0 && <li className="buscador-vacio">Nada con “{q}”.</li>}
        {resultados.map((r, i) => (
          <li
            key={`${r.tipo}-${r.id}`}
            id={`res-${i}`}
            role="option"
            aria-selected={i === activo}
            className={`buscador-item${i === activo ? ' activo' : ''}`}
            onMouseEnter={() => setActivo(i)}
            onClick={() => ir(r)}
          >
            <span className="buscador-titulo">{r.titulo}</span>
            {r.detalle && <span className="buscador-detalle">{r.detalle}</span>}
            <span className="buscador-tipo">{ETIQUETA_GRUPO[r.tipo]}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
