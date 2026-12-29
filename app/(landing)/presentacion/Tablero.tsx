'use client';

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import Sistemas from '../../../supabase/catalogo/planes/utn-sistemas-2023.json';
import { CareerData } from '../../../src/domain/entities/Materia';
import { EstadoMateria, MateriasEstado } from '../../../src/domain/entities/Progreso';
import { armarCareerData } from '../../../src/lib/catalogo/armar';
import { cargarIndice, cargarPlanes, getCareerData } from '../../../src/lib/catalogo/cliente';
import { PlanDatos } from '../../../src/lib/catalogo/tipos';
import { evaluarCorrelatividades } from '../../../src/domain/services/evaluarCorrelatividades';
import { armarRecorrido, materiasDeLosAnios } from '../../../src/lib/landing/recorrido';

const PASO = 380; // ms entre materia y materia
const INICIO = 1400; // ms con el plan sin marcar
const FINAL = 2600; // ms con el recorrido terminado

type Ejemplo = { career: CareerData; carrera: string; facultad: string };
const RESPALDO: Ejemplo = { career: armarCareerData(Sistemas as unknown as PlanDatos), carrera: 'Ingeniería en Sistemas de Información', facultad: 'UTN Facultad Regional La Plata' };

// Un plan cargado al azar en cada visita (con al menos 3 materias en 1º y 2º).
async function elegirEjemplo(): Promise<Ejemplo> {
  const indice = await cargarIndice();
  const candidatos = [...indice.planes].sort(() => Math.random() - 0.5);
  for (const p of candidatos) {
    if ((await cargarPlanes([p.id])).length) continue;
    const career = getCareerData(p.id);
    const [a, b] = materiasDeLosAnios(career);
    if (a.length >= 3 && b.length >= 3) {
      return { career, carrera: p.nombre, facultad: indice.facultades.find(f => f.id === p.facultad_id)?.nombre ?? '' };
    }
  }
  return RESPALDO;
}

const CLASE: Partial<Record<EstadoMateria, string>> = { aprobada: 'aprobada', cursada: 'cursada', cursando: 'cursando', available: 'pendiente' };
const LEYENDA = [['aprobada', 'Aprobada'], ['cursada', 'Cursada'], ['cursando', 'Cursando'], ['pendiente', 'Disponible'], ['bloqueada', 'Bloqueada']] as const;

// 1º y 2º año de un plan de ejemplo: se marcan las de 1º al azar y las de 2º
// se van destrabando con el motor real de correlativas; las que quedan
// disponibles pasan a cursando. Después vuelve a empezar con otro recorrido.
// Con "reducir movimiento" se muestra un recorrido ya terminado.
export default function Tablero() {
  const ref = useRef<HTMLElement>(null);
  const [ejemplo, setEjemplo] = useState<Ejemplo | null>(null);
  const [estados, setEstados] = useState<MateriasEstado>({});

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
      pasos.forEach((p, i) => timers.push(window.setTimeout(() => setEstados(p), i === 0 ? 0 : INICIO + (i - 1) * PASO)));
      timers.push(window.setTimeout(ciclo, INICIO + pasos.length * PASO + FINAL));
    };
    const obs = new IntersectionObserver(([e]) => (e.isIntersecting ? ciclo() : cortar()));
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
  const clase = (id: string) => CLASE[vistos[id] ?? 'available'] ?? 'bloqueada';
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
      <div className="lp-plan" aria-hidden="true">
        {[primero, segundo].map((materias, n) => (
          <div key={n} className="lp-columna">
            <span className="lp-columna-titulo">{n + 1}º año</span>
            {materias.map(m => <span key={m.id} className={`lp-materia ${clase(m.id)}`}>{m.name}</span>)}
          </div>
        ))}
      </div>
    </section>
  );
}
