'use client';

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import Sistemas from '../../../supabase/catalogo/planes/utn-sistemas-2023.json';
import { CareerData } from '../../../src/domain/entities/Materia';
import { MateriasEstado } from '../../../src/domain/entities/Progreso';
import { armarCareerData } from '../../../src/lib/catalogo/armar';
import { cargarIndice, cargarPlanes, getCareerData } from '../../../src/lib/catalogo/cliente';
import { PlanDatos } from '../../../src/lib/catalogo/tipos';
import { evaluarCorrelatividades } from '../../../src/domain/services/evaluarCorrelatividades';
import { iconoEstado } from '../../../src/components/plan/PlanAnios';
import { armarRecorrido, materiasDeLosAnios } from '../../../src/lib/landing/recorrido';

const PASO = 380; // ms entre materia y materia
const INICIO = 1400; // ms con el plan sin marcar
const FINAL = 2600; // ms con el recorrido terminado

type Ejemplo = { career: CareerData; carrera: string; facultad: string };
const RESPALDO: Ejemplo = { career: armarCareerData(Sistemas as unknown as PlanDatos), carrera: 'Ingeniería en Sistemas de Información', facultad: 'UTN Facultad Regional La Plata' };

// Un plan cargado al azar en cada visita.
async function elegirEjemplo(): Promise<Ejemplo> {
  const indice = await cargarIndice();
  const candidatos = [...indice.planes].sort(() => Math.random() - 0.5);
  for (const p of candidatos) {
    if ((await cargarPlanes([p.id])).length) continue;
    const career = getCareerData(p.id);
    const [a, b] = materiasDeLosAnios(career);
    // Que se vea el destrabe: al menos 3 de 2º arrancan bloqueadas y se habilitan
    // en un recorrido de prueba.
    const pasos = armarRecorrido(career);
    const seDestraban = b.filter(m => pasos[0][m.id] === 'disabled' && pasos[pasos.length - 1][m.id] !== 'disabled').length;
    if (a.length >= 3 && seDestraban >= 3) {
      return { career, carrera: p.nombre, facultad: indice.facultades.find(f => f.id === p.facultad_id)?.nombre ?? '' };
    }
  }
  return RESPALDO;
}

const LEYENDA = [['aprobada', 'Aprobada'], ['cursada', 'Cursada'], ['cursando', 'Cursando'], ['pendiente', 'Disponible'], ['bloqueada', 'Bloqueada']] as const;

// 1º y 2º año de un plan de ejemplo: se marcan las de 1º al azar y las de 2º
// se van destrabando con el motor real de correlativas; las que quedan
// disponibles pasan a cursando. Después vuelve a empezar con otro recorrido.
// Con "reducir movimiento" se muestra un recorrido ya terminado.
export default function Tablero() {
  const ref = useRef<HTMLElement>(null);
  const [ejemplo, setEjemplo] = useState<Ejemplo | null>(null);
  const [estados, setEstados] = useState<MateriasEstado>({});
  // Las de 2º que se destrabaron en el último paso: se resaltan un momento.
  const [nuevas, setNuevas] = useState<string[]>([]);

  useEffect(() => {
    let vivo = true;
    elegirEjemplo().catch(() => RESPALDO).then(e => { if (vivo) setEjemplo(e); });
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true });
    return () => lenis.destroy();
  }, []);

  useEffect(() => {
    if (!ejemplo) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const pasos = armarRecorrido(ejemplo.career);
      const id = window.setTimeout(() => setEstados(pasos[pasos.length - 1]), 0);
      return () => window.clearTimeout(id);
    }
    // Un solo ciclo a la vez: al arrancar uno o al salir de pantalla se cortan
    // los pasos pendientes (si no, al volver a la sección corrían dos recorridos
    // intercalados).
    const timers: number[] = [];
    const cortar = () => { timers.forEach(window.clearTimeout); timers.length = 0; };
    const ciclo = () => {
      cortar();
      const pasos = armarRecorrido(ejemplo.career);
      pasos.forEach((p, i) => {
        const destrabadas = i === 0 ? [] : Object.keys(p).filter(id => pasos[i - 1][id] === 'disabled' && p[id] !== 'disabled');
        timers.push(window.setTimeout(() => { setEstados(p); setNuevas(destrabadas); }, i === 0 ? 0 : INICIO + (i - 1) * PASO));
      });
      timers.push(window.setTimeout(ciclo, INICIO + pasos.length * PASO + FINAL));
    };
    // Si ya está corriendo, volver a entrar en pantalla no lo reinicia.
    const obs = new IntersectionObserver(([e]) => { if (!e.isIntersecting) cortar(); else if (!timers.length) ciclo(); });
    if (ref.current) obs.observe(ref.current);
    return () => {
      obs.disconnect();
      cortar();
    };
  }, [ejemplo]);

  const { career, carrera, facultad } = ejemplo ?? RESPALDO;
  const [primero, segundo] = materiasDeLosAnios(career);
  // Hasta que arranca la animación, el plan sin marcar.
  const vistos = Object.keys(estados).length ? estados : evaluarCorrelatividades({}, career);
  const destrabadas = segundo.filter(m => vistos[m.id] && vistos[m.id] !== 'disabled').length;

  return (
    <section ref={ref} className="lp-sec lp-recorrido" aria-label="Un plan de estudios destrabándose">
      <div className="lp-recorrido-texto">
        <p className="lp-anio">Cada materia destraba la que sigue</p>
        <p className="lp-recorrido-bajada">
          Marcás lo que aprobaste y lo que tenés cursado, y la app calcula las correlativas por vos.
        </p>
        <p className="lp-contador"><b>{destrabadas}</b> de {segundo.length} materias de 2º disponibles</p>
        <ul className="lp-leyenda">
          {LEYENDA.map(([c, t]) => <li key={c} className={c}>{t}</li>)}
        </ul>
        <p className="lp-ejemplo">Ejemplo: {carrera}{facultad && `, ${facultad}`}</p>
      </div>
      {/* Las mismas tarjetas que la sección Plan de la app. */}
      <div className="lp-plan" aria-hidden="true">
        {[primero, segundo].map((materias, n) => (
          <div key={n} className="year-panel">
            <div className="year-panel-header">
              <h2 className="year-panel-title" style={{ color: `var(--n${n + 1})` }}>Año {n + 1}</h2>
            </div>
            <div className="subject-grid">
              {materias.map(m => {
                const estado = vistos[m.id] ?? 'available';
                return (
                  <div key={m.id} className={`subject-card ${estado}${nuevas.includes(m.id) ? ' lp-destrabada' : ''}`}>
                    <div className="subject-num">{m.num}</div>
                    <div className="subject-name">{m.name}</div>
                    <div className="subject-status-icon">{iconoEstado(estado)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
