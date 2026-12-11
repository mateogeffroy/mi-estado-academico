'use client';

import { useState } from 'react';
import { CareerData } from '../../domain/entities/Materia';
import { MateriasEstado } from '../../domain/entities/Progreso';
import { Simulacion, simularDestrabe } from '../../domain/services/simularDestrabe';
import { nombreLimpio } from '../../domain/services/agenda';

type Opcion = 'nada' | 'cursada' | 'aprobada';

// "¿Qué destrabo?": elegís cómo te iría en lo que estás cursando o te queda
// rendir, y ves al instante qué materias se te habilitan y gracias a cuáles.
export default function SimuladorDestrabe({ estados, career }: { estados: MateriasEstado; career: CareerData }) {
  const enJuego = career.ALL.filter(m => !m.isElectivePlaceholder && (estados[m.id] === 'cursando' || estados[m.id] === 'cursada'));
  const [sim, setSim] = useState<Simulacion>(() => Object.fromEntries(enJuego.map(m => [m.id, 'aprobada'])));

  const elegir = (id: string, o: Opcion) => setSim(s => {
    const resto = { ...s };
    delete resto[id];
    return o === 'nada' ? resto : { ...resto, [id]: o };
  });
  const todas = (o: 'aprobada' | 'nada') => setSim(o === 'nada' ? {} : Object.fromEntries(enJuego.map(m => [m.id, 'aprobada'])));

  const destrabadas = simularDestrabe(estados, sim, career);

  if (enJuego.length === 0) {
    return <p className="vacio-sub">No tenés materias cursando ni finales pendientes para simular.</p>;
  }

  return (
    <div className="sim">
      <section className="sim-seccion">
        <div className="panel-cabecera">
          <h3 className="etiqueta">Si te va así…</h3>
          <span className="sim-atajos">
            <button type="button" className="ui-link" onClick={() => todas('aprobada')}>Aprobar todas</button>
            <button type="button" className="ui-link" onClick={() => todas('nada')}>Limpiar</button>
          </span>
        </div>
        <ul className="sim-lista">
          {enJuego.map(m => {
            const actual: Opcion = sim[m.id] ?? 'nada';
            const opciones: Opcion[] = estados[m.id] === 'cursando' ? ['nada', 'cursada', 'aprobada'] : ['nada', 'aprobada'];
            return (
              <li key={m.id} className="sim-fila">
                <span className="sim-nombre">
                  {nombreLimpio(m.name)}
                  <span className="sim-sub">{estados[m.id] === 'cursando' ? 'Cursando' : 'Falta el final'}</span>
                </span>
                <span className="sim-seg" role="radiogroup" aria-label={`Simulación de ${nombreLimpio(m.name)}`}>
                  {opciones.map(o => (
                    <button key={o} type="button" role="radio" aria-checked={actual === o} className={`sim-seg-op ${o}${actual === o ? ' activa' : ''}`} onClick={() => elegir(m.id, o)}>
                      {o === 'nada' ? '—' : o === 'cursada' ? 'Cursada' : 'Aprobada'}
                    </button>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="sim-seccion" aria-live="polite">
        <h3 className="etiqueta">
          {destrabadas.length ? <>Destrabás <span className="num sim-total">{destrabadas.length}</span> {destrabadas.length === 1 ? 'materia' : 'materias'}</> : 'Todavía no destrabás nada nuevo'}
        </h3>
        {destrabadas.length > 0 && (
          <ul className="sim-lista">
            {destrabadas.map(d => (
              <li key={d.materia.id} className="sim-fila sim-destrabada">
                <span className="sim-nombre">
                  {nombreLimpio(d.materia.name)}
                  {d.gracias.length > 0 && <span className="sim-sub">Gracias a {d.gracias.map(g => nombreLimpio(g.name)).join(', ')}</span>}
                </span>
                {d.materia.level ? <span className="sim-nivel num">{d.materia.level}° año</span> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
