'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAhora, useCursada } from '../../src/context/useCursada';
import { getCuatrimestreActual } from '../../src/lib/data/calendario';
import { DIAS, nombreLimpio } from '../../src/domain/services/agenda';
import Select from '../../src/components/ui/Select';
import HorarioSemanal from '../../src/components/HorarioSemanal';

type Cuatri = '1' | '2';

export default function Horario() {
  const ahora = useAhora();
  // LayoutClient no renderiza las páginas en el servidor (espera la sesión),
  // así que leer localStorage al inicializar no rompe la hidratación.
  const [cuatri, setCuatri] = useState<Cuatri>(() => {
    const guardado = typeof window !== 'undefined' ? localStorage.getItem('filtroCuatrimestre') : null;
    return guardado === '1' || guardado === '2' ? guardado : getCuatrimestreActual();
  });
  const [semana, setSemana] = useState(0); // 0 = esta semana
  const { cursando, horario, eventos } = useCursada(cuatri);

  const elegirCuatri = (c: Cuatri) => {
    setCuatri(c);
    localStorage.setItem('filtroCuatrimestre', c);
  };

  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7) + semana * 7);
  const viernes = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 4);
  const rango = `${lunes.getDate()}/${lunes.getMonth() + 1} – ${viernes.getDate()}/${viernes.getMonth() + 1}`;

  const conHorario = new Set(DIAS.flatMap(d => horario[d].map(b => b.materiaId)));
  const sinHorario = cursando.filter(m => !conHorario.has(m.id));

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1>Horario</h1>
          <p className="pantalla-sub">
            Semana <span className="num">{rango}</span>
            {semana !== 0 && <> · <button type="button" className="ui-link" onClick={() => setSemana(0)}>Volver a esta semana</button></>}
          </p>
        </div>
        <div className="horario-controles">
          <button type="button" className="ui-icon-btn" aria-label="Semana anterior" onClick={() => setSemana(s => s - 1)}>‹</button>
          <button type="button" className="ui-icon-btn" aria-label="Semana siguiente" onClick={() => setSemana(s => s + 1)}>›</button>
          <Select<Cuatri>
            ariaLabel="Cuatrimestre"
            value={cuatri}
            onChange={elegirCuatri}
            options={[{ value: '1', label: '1º cuatrimestre' }, { value: '2', label: '2º cuatrimestre' }]}
          />
        </div>
      </header>

      {cursando.length === 0 ? (
        <section className="panel vacio">
          <p>No tenés materias en curso.</p>
          <Link href="/cuatrimestre" className="ui-link">Armá tu cuatrimestre</Link>
        </section>
      ) : (
        <section className="panel horario-panel">
          <HorarioSemanal horario={horario} lunes={lunes} ahora={ahora} eventos={eventos} />
        </section>
      )}

      {sinHorario.length > 0 && (
        <section className="panel">
          <h2 className="etiqueta panel-titulo">Sin horario este cuatrimestre</h2>
          <ul className="lista-simple">
            {sinHorario.map(m => (
              <li key={m.id}>
                <Link href={`/materia/${m.id}`}>{nombreLimpio(m.name)}</Link>
                <span className="vacio-sub">{m.comisiones?.length ? 'Elegí una comisión' : 'Cargá el horario'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
