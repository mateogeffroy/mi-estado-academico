'use client';

import PanelLateral from './materia/PanelLateral';
import { ICONOS } from './shell/navegacion';

// Subir la versión hace que el aviso se vuelva a mostrar una vez.
export const UPDATE_VERSION_KEY = 'seen_update_v4';

const NOVEDADES = [
  { icono: ICONOS.inicio, texto: 'Un inicio con lo que tenés hoy y lo que viene en la semana.' },
  { icono: ICONOS.examenes, texto: 'Parciales, entregas y finales en Eventos, con cuenta regresiva.' },
  { icono: ICONOS.cuatrimestre, texto: 'Armá tu cuatrimestre y mirá los choques de horario.' },
  { icono: ICONOS.opinion, texto: 'Si algo falla o tenés una idea, contanos desde "Dejanos tu opinión".' },
];

export default function UpdateModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <PanelLateral ariaLabel="Novedades" onCerrar={onClose}>
      <div className="md">
        <div className="md-cabecera">
          <h2 className="md-titulo">Hay versión nueva</h2>
          <p className="pantalla-sub">Rediseñamos la app para que tengas tu cursada a mano.</p>
        </div>
        <ul className="novedades">
          {NOVEDADES.map(n => (
            <li key={n.texto}><span className="login-funcion-icono">{n.icono}</span>{n.texto}</li>
          ))}
        </ul>
        <div className="md-acciones">
          <button type="button" className="boton" onClick={onClose}>Empezar</button>
        </div>
      </div>
    </PanelLateral>
  );
}
