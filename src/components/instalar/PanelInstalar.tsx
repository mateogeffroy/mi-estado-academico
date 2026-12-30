'use client';

import PanelLateral from '../materia/PanelLateral';
import { comoInstalar } from './comoInstalar';
import { useInstalar } from './useInstalar';

export default function PanelInstalar({ onCerrar }: { onCerrar: () => void }) {
  const { hayPrompt, instalar } = useInstalar();
  const como = comoInstalar(navigator.userAgent, { hayPrompt, toquesMac: navigator.maxTouchPoints > 1 });

  return (
    <PanelLateral ariaLabel="Instalar la app" onCerrar={onCerrar}>
      <div className="md">
        <div className="md-cabecera">
          <h2 className="md-titulo">Instalá la app</h2>
          <p className="pantalla-sub">Abrila desde tu pantalla de inicio o tu escritorio, como cualquier app, sin la barra del navegador.</p>
        </div>
        {como.tipo === 'boton' && (
          <div className="md-acciones">
            <button type="button" className="boton" onClick={async () => { await instalar(); onCerrar(); }}>Instalar</button>
          </div>
        )}
        {como.tipo === 'pasos' && (
          <div className="md-seccion">
            <p>{como.donde}</p>
            <ol className="instalar-pasos">{como.pasos.map(p => <li key={p}>{p}</li>)}</ol>
          </div>
        )}
        {como.tipo === 'no' && <p>{como.texto}</p>}
        <p className="pantalla-sub">Si ahora no querés, la podés instalar cuando quieras desde «Instalar la app» en el menú.</p>
      </div>
    </PanelLateral>
  );
}
