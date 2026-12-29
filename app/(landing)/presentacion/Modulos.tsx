'use client';

import { useState, useSyncExternalStore } from 'react';
import Sistemas from '../../../supabase/catalogo/planes/utn-sistemas-2023.json';
import { armarCareerData } from '../../../src/lib/catalogo/armar';
import { PlanDatos } from '../../../src/lib/catalogo/tipos';
import { Comision } from '../../../src/domain/entities/Materia';
import { EstadoMateria, MateriasEstado } from '../../../src/domain/entities/Progreso';
import { BloqueClase, Dia, DIAS, ItemAgenda, nombreLimpio } from '../../../src/domain/services/agenda';
import HoyTimeline from '../../../src/components/inicio/HoyTimeline';
import BarraCarrera from '../../../src/components/inicio/BarraCarrera';
import CuentaRegresiva from '../../../src/components/inicio/CuentaRegresiva';
import HorarioSemanal from '../../../src/components/HorarioSemanal';
import SimuladorDestrabe from '../../../src/components/plan/SimuladorDestrabe';
import ComisionesMateria from '../../../src/components/materia/ComisionesMateria';
import LogoIcono from '../../../src/components/shell/LogoIcono';
import { ICONOS } from '../../../src/components/shell/navegacion';

// Los módulos de la app con sus componentes reales y un alumno de ejemplo de
// Sistemas (UTN FRLP) en 3º año.
const career = armarCareerData(Sistemas as unknown as PlanDatos);
const CURSANDO = ['SIS-19', 'SIS-20', 'SIS-22', 'SIS-23'];
const estados: MateriasEstado = Object.fromEntries(career.ALL.flatMap((m): [string, EstadoMateria][] => {
  if (m.isElectivePlaceholder) return [];
  if ((m.level ?? 9) <= 2 || ['UTN-ECO', 'SIS-21'].includes(m.id)) return [[m.id, 'aprobada']];
  if (m.id === 'UTN-PYE') return [[m.id, 'cursada']];
  if (CURSANDO.includes(m.id)) return [[m.id, 'cursando']];
  return [];
}));

const materia = (id: string) => career.getSubjectById(id)!;
const diaDe = (nombre: string) => DIAS.find(d => nombre.startsWith(d))!;
const bloques = (id: string, c: Comision): BloqueClase[] => c.dias.map((d, i) => ({
  id: `${id}-${c.id}-${i}`, materiaId: id, materia: nombreLimpio(materia(id).name),
  dia: diaDe(d.nombre), inicio: d.inicio, fin: d.fin, comision: c.id, cuatrimestre: '1',
}));
const comision = (id: string, c: string) => materia(id).comisiones!.find(x => x.id === c)!;

const ELEGIDAS: Record<string, string> = { 'SIS-19': 'S31', 'SIS-20': 'S31', 'SIS-22': 'S31', 'SIS-23': 'S31' };
const horarioCon = (elegidas: Record<string, string>) => {
  const h = Object.fromEntries(DIAS.map(d => [d, [] as BloqueClase[]])) as Record<Dia, BloqueClase[]>;
  for (const [id, c] of Object.entries(elegidas)) for (const b of bloques(id, comision(id, c))) h[b.dia].push(b);
  return h;
};
const aMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const choques = (id: string, c: Comision, elegidas: Record<string, string>) => {
  const otros = Object.entries(elegidas).filter(([m]) => m !== id).flatMap(([m, x]) => bloques(m, comision(m, x)));
  return bloques(id, c).flatMap(b => otros.filter(o => o.dia === b.dia && aMin(o.inicio) < aMin(b.fin) && aMin(b.inicio) < aMin(o.fin)));
};

const HOY: ItemAgenda[] = [
  { kind: 'clase', materiaId: 'SIS-19', titulo: 'Bases de Datos', inicio: '08:00', fin: '11:00', cuatrimestre: '1', estado: 'pasado' },
  { kind: 'clase', materiaId: 'SIS-22', titulo: 'Análisis Numérico', inicio: '11:00', fin: '14:00', cuatrimestre: '1', estado: 'ahora' },
  { kind: 'evento', materiaId: 'SIS-20', titulo: 'Entrega del TP de Desarrollo', inicio: '18:00', fin: null, tipo: 'entrega', estado: 'proximo' },
];

// Fechas relativas a hoy: solo en el navegador, para que el HTML estático no
// quede con la fecha del build.
const sinSuscripcion = () => () => {};
const useEnNavegador = () => useSyncExternalStore(sinSuscripcion, () => true, () => false);
const enDias = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function eventosDeEjemplo() {
  return [
    { dias: 2, nombre: 'Parcial de Análisis Numérico', materiaId: 'SIS-22', tipo: 'parcial' as const, hora: '18:00' },
    { dias: 9, nombre: 'Entrega del TP de Desarrollo', materiaId: 'SIS-20', tipo: 'entrega' as const, hora: '23:59' },
    { dias: 23, nombre: 'Final de Probabilidades', materiaId: 'UTN-PYE', tipo: 'final' as const, hora: '09:00' },
  ].map((e, i) => ({
    evento: { id: String(i), materiaId: e.materiaId, nombre: e.nombre, tipo: e.tipo, fecha: enDias(e.dias), hora: e.hora, nota: null },
    materia: nombreLimpio(materia(e.materiaId).name),
    dias: e.dias,
  }));
}

function Cuatrimestre() {
  const [elegidas, setElegidas] = useState(ELEGIDAS);
  const m = materia('SIS-20');
  return (
    <div className="panel">
      <div className="md-segunda-titulo">Comisiones de {nombreLimpio(m.name)}</div>
      <ComisionesMateria
        comisiones={m.comisiones!.filter(c => c.duration !== '2')}
        elegida={elegidas['SIS-20']}
        onElegir={c => setElegidas({ ...elegidas, 'SIS-20': c })}
        aviso={c => {
          const ch = choques('SIS-20', c, elegidas);
          return ch.length
            ? <span className="cuatri-choques">se pisa con {ch[0].materia}, {ch[0].dia.slice(0, 3)} {ch[0].inicio}–{ch[0].fin}</span>
            : <span className="cuatri-entra">entra</span>;
        }}
      />
    </div>
  );
}

export default function Modulos() {
  const enNavegador = useEnNavegador();
  const eventos = eventosDeEjemplo();

  return (
    <>
      <Modulo titulo="Inicio" texto="Al abrir la app ves las clases de hoy, lo que tenés que entregar y cómo vas en la carrera.">
        <div className="lp-modulo-pila" inert>
          <div className="panel"><HoyTimeline items={HOY} vacio={null} /></div>
          <div className="panel"><BarraCarrera career={career} estados={estados} /></div>
        </div>
      </Modulo>

      <Modulo titulo="Plan" texto="Marcás lo que aprobaste, lo que tenés cursado y lo que estás cursando. Las correlativas se calculan solas y podés simular qué destrabás según cómo te vaya.">
        <div className="panel"><SimuladorDestrabe estados={estados} career={career} /></div>
      </Modulo>

      <Modulo titulo="Cuatrimestre" texto="Elegís las materias y la comisión de cada una. La app te avisa cuál entra y cuál se pisa con lo que ya elegiste. Probá elegir otra comisión.">
        <Cuatrimestre />
      </Modulo>

      <Modulo titulo="Horario" texto="Tu semana con las clases de cada materia, sin las horas libres de por medio.">
        <div className="panel horario-panel" inert><HorarioSemanal horario={horarioCon(ELEGIDAS)} alto={300} /></div>
      </Modulo>

      <Modulo titulo="Eventos" texto="Parciales, entregas y finales, con la cuenta regresiva de cada uno.">
        <div className="panel" inert>{enNavegador && <CuentaRegresiva examenes={eventos} exacta />}</div>
      </Modulo>
    </>
  );
}

function Modulo({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <article className="lp-funcion">
      <div className="lp-funcion-texto">
        <h3>{titulo}</h3>
        <p>{texto}</p>
      </div>
      <div className="lp-modulo">{children}</div>
    </article>
  );
}

// Inicio como se ve en el celular, dentro de un teléfono.
const TABS = [['inicio', 'Inicio'], ['horario', 'Horario'], ['examenes', 'Eventos'], ['plan', 'Plan'], ['mas', 'Más']] as const;

export function Celular() {
  const enNavegador = useEnNavegador();
  return (
    <div className="lp-celular" inert>
      <div className="lp-celular-pantalla">
        <div className="lp-celular-cabecera"><LogoIcono size={26} /><span>Hoy</span></div>
        <div className="lp-celular-contenido">
          <HoyTimeline items={HOY} vacio={null} />
          <div className="panel">{enNavegador && <CuentaRegresiva examenes={eventosDeEjemplo()} limite={2} />}</div>
        </div>
        <nav className="lp-celular-tabs">
          {TABS.map(([icono, texto], i) => (
            <span key={icono} className={i === 0 ? 'activa' : undefined}>{ICONOS[icono]}{texto}</span>
          ))}
        </nav>
      </div>
    </div>
  );
}
