import { ReactNode } from 'react';
import { agendaDelDia } from '../../domain/services/agenda';
import { proximosExamenes } from '../../domain/services/examenes';
import { useAhora, useCursada } from '../../context/useCursada';

const icono = (d: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

export const ICONOS = {
  inicio: icono(<><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></>),
  horario: icono(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  examenes: icono(<><path d="M8 3h8l3 3v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /><path d="M9 12l2 2 4-4" /></>),
  plan: icono(<><path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z" /></>),
  cuatrimestre: icono(<><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>),
  roadmap: icono(<><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8 18h6a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6" /></>),
  perfil: icono(<><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>),
  mas: icono(<><circle cx="5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="19" cy="12" r="1.2" /></>),
  buscar: icono(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>),
  sol: icono(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  luna: icono(<><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></>),
  opinion: icono(<><path d="M20 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z" /></>),
  salir: icono(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>),
};

export type ClaveSeccion = 'inicio' | 'horario' | 'examenes' | 'plan' | 'cuatrimestre' | 'roadmap' | 'perfil';

export const SECCIONES: { clave: ClaveSeccion; href: string; label: string; icono: ReactNode }[] = [
  { clave: 'inicio', href: '/', label: 'Inicio', icono: ICONOS.inicio },
  { clave: 'horario', href: '/horario', label: 'Horario', icono: ICONOS.horario },
  { clave: 'examenes', href: '/eventos', label: 'Eventos', icono: ICONOS.examenes },
  { clave: 'plan', href: '/plan', label: 'Plan', icono: ICONOS.plan },
  { clave: 'cuatrimestre', href: '/cuatrimestre', label: 'Cuatrimestre', icono: ICONOS.cuatrimestre },
  { clave: 'roadmap', href: '/roadmap', label: 'Roadmap', icono: ICONOS.roadmap },
  { clave: 'perfil', href: '/perfil', label: 'Perfil', icono: ICONOS.perfil },
];

export const esActiva = (href: string, pathname: string | null) =>
  href === '/' ? pathname === '/' : !!pathname?.startsWith(href);

export interface Badges {
  examenes: { texto: string; urgente: boolean } | null;
  enClase: boolean;
}

export function useBadges(): Badges {
  const ahora = useAhora();
  const { horario, eventos, nombreDe } = useCursada();
  const proximo = proximosExamenes(eventos, nombreDe, ahora)[0];
  return {
    examenes: proximo ? { texto: proximo.dias === 0 ? 'hoy' : `${proximo.dias}d`, urgente: proximo.dias <= 3 } : null,
    enClase: agendaDelDia(ahora, horario, [], nombreDe).some(i => i.estado === 'ahora'),
  };
}
