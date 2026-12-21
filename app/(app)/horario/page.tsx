'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ICONOS } from '../../../src/components/shell/navegacion';
import { useAhora, useCursada } from '../../../src/context/useCursada';
import { getCuatrimestreActual } from '../../../src/lib/data/calendario';
import { DIAS, nombreLimpio } from '../../../src/domain/services/agenda';
import Select from '../../../src/components/ui/Select';
import HorarioSemanal from '../../../src/components/HorarioSemanal';
import { IconoAnterior, IconoSiguiente } from '../../../src/components/ui/IconoCerrar';

type Cuatri = '1' | '2';

export default function Horario() {
  const ahora = useAhora();
  const [semana, setSemana] = useState(0); // 0 = esta semana
  // Por defecto, el cuatrimestre de la semana que se está mirando. Elegir otro
  // vale hasta volver a esta semana; no se guarda entre visitas.
  const [cuatriElegido, setCuatriElegido] = useState<Cuatri | null>(null);

  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7) + semana * 7);
  const cuatri = cuatriElegido ?? getCuatrimestreActual(lunes);
  const { cursando, horario, eventos } = useCursada(cuatri);

  // La semana termina el viernes, o el sábado/domingo si hay clases esos días.
  const ultimoDia = horario.Domingo.length ? 6 : horario.Sábado.length ? 5 : 4;
  const fin = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + ultimoDia);
  const rango = `${lunes.getDate()}/${lunes.getMonth() + 1} – ${fin.getDate()}/${fin.getMonth() + 1}`;
  const volver = () => { setSemana(0); setCuatriElegido(null); };

  const conHorario = new Set(DIAS.flatMap(d => horario[d].map(b => b.materiaId)));
  const sinHorario = cursando.filter(m => !conHorario.has(m.id));

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mi <span>horario</span></h1>
          <p className="pantalla-sub horario-semana">
            <button type="button" className="ui-icon-btn" aria-label="Semana anterior" onClick={() => setSemana(s => s - 1)}><IconoAnterior /></button>
            <span>Semana <span className="num">{rango}</span></span>
            <button type="button" className="ui-icon-btn" aria-label="Semana siguiente" onClick={() => setSemana(s => s + 1)}><IconoSiguiente /></button>
            {(semana !== 0 || cuatriElegido) && <button type="button" className="ui-link" onClick={volver}>Volver a esta semana</button>}
          </p>
        </div>
        <div className="horario-controles">
          <Select<Cuatri>
            ariaLabel="Cuatrimestre"
            value={cuatri}
            onChange={setCuatriElegido}
            options={[{ value: '1', label: '1º cuatrimestre' }, { value: '2', label: '2º cuatrimestre' }]}
          />
        </div>
      </header>

      {cursando.length === 0 ? (
        <section className="panel vacio">
          <p>No tenés materias en curso.</p>
          <Link href="/cuatrimestre" className="boton secundario">{ICONOS.cuatrimestre} Armá tu cuatrimestre</Link>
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
