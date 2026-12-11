'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { usePlan } from '../../src/context/PlanContext';
import { useAhora, useCursada } from '../../src/context/useCursada';
import { proximosExamenes, ExamenProximo } from '../../src/domain/services/examenes';
import CuentaRegresiva from '../../src/components/inicio/CuentaRegresiva';
import AsignarFinal from '../../src/components/examenes/AsignarFinal';
import FormEvento from '../../src/components/examenes/FormEvento';
import PanelLateral from '../../src/components/materia/PanelLateral';
import ProLock from '../../src/components/pro/ProLock';
import { IconoMas } from '../../src/components/ui/IconoCerrar';

function agruparPorSemana(examenes: ExamenProximo[], hoy: Date) {
  const finDeSemana = 7 - ((hoy.getDay() + 6) % 7) - 1; // días hasta el domingo
  const grupos: { titulo: string; items: ExamenProximo[] }[] = [
    { titulo: 'Esta semana', items: [] },
    { titulo: 'La semana que viene', items: [] },
    { titulo: 'Más adelante', items: [] },
  ];
  for (const e of examenes) grupos[e.dias <= finDeSemana ? 0 : e.dias <= finDeSemana + 7 ? 1 : 2].items.push(e);
  return grupos.filter(g => g.items.length);
}

export default function Examenes() {
  const ahora = useAhora();
  const { careerData, materias } = usePlan();
  const { cursando, eventos, nombreDe } = useCursada();
  const [agregando, setAgregando] = useState(false);
  const cerrarForm = useCallback(() => setAgregando(false), []);

  const examenes = proximosExamenes(eventos, nombreDe, ahora);
  const cursadas = careerData.ALL.filter(m => materias[m.id] === 'cursada' && !m.isElectivePlaceholder);
  const opcionesMateria = cursando.map(m => ({ value: m.id, label: nombreDe(m.id) }));

  return (
    <main className="pantalla">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Mis <span>exámenes</span></h1>
          <p className="pantalla-sub">
            {examenes.length ? <>Próximo en <span className="num">{examenes[0].dias === 0 ? 'hoy' : `${examenes[0].dias} días`}</span>: {examenes[0].materia}</> : 'Sin exámenes por delante'}
          </p>
        </div>
        <button type="button" className="boton" onClick={() => setAgregando(true)}><IconoMas /> Agregar examen</button>
      </header>

      {agregando && (
        <PanelLateral ariaLabel="Agregar examen" onCerrar={cerrarForm}>
          <div className="md">
            <h2 className="md-titulo">Agregar examen</h2>
            {opcionesMateria.length ? (
              <FormEvento materias={opcionesMateria} onListo={cerrarForm} />
            ) : (
              <div className="vacio"><p>Primero marcá qué materias estás cursando.</p><Link href="/cuatrimestre" className="ui-link">Armá tu cuatrimestre</Link></div>
            )}
          </div>
        </PanelLateral>
      )}

      {examenes.length === 0 ? (
        <section className="panel"><CuentaRegresiva examenes={[]} /></section>
      ) : (
        agruparPorSemana(examenes, ahora).map(g => (
          <section key={g.titulo} className="panel">
            <h2 className="etiqueta panel-titulo">{g.titulo}</h2>
            <CuentaRegresiva examenes={g.items} limite={50} />
          </section>
        ))
      )}

      {cursadas.length > 0 && (
        <section className="panel" aria-labelledby="finales-pendientes">
          <h2 id="finales-pendientes" className="etiqueta panel-titulo">Finales para rendir</h2>
          <ul className="af-lista">
            {cursadas.map(m => (
              <li key={m.id}>
                <Link href={`/materia/${m.id}`} className="af-materia">{nombreDe(m.id)}</Link>
                <AsignarFinal materiaId={m.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <ProLock titulo="Recordatorios antes de cada examen" descripcion="Te avisamos por mail o notificación unos días antes." />
    </main>
  );
}
