'use client';

import { useState } from 'react';

const BENEFICIOS = [
  { titulo: 'Recordatorios', texto: 'Un aviso por mail o notificación unos días antes de cada examen y entrega.' },
  { titulo: 'Google Calendar', texto: 'Tus clases y exámenes sincronizados con tu calendario, sin cargarlos dos veces.' },
  { titulo: 'Planificador avanzado', texto: 'Compará varios armados de cuatrimestre y elegí el que mejor te queda.' },
  { titulo: 'Sin anuncios', texto: 'La app limpia, solo con lo tuyo.' },
];

export default function Pro() {
  const [anotado, setAnotado] = useState(false);
  return (
    <main className="pantalla pantalla-angosta">
      <header>
        <span className="pro-chip">Pro</span>
        <h1 className="pro-titulo">Tu cursada, un paso adelante</h1>
        <p className="pantalla-sub">Próximamente. Estamos terminando estas funciones; todo lo que usás hoy sigue siendo gratis.</p>
      </header>
      <ul className="pro-beneficios">
        {BENEFICIOS.map(b => (
          <li key={b.titulo} className="panel">
            <strong>{b.titulo}</strong>
            <span>{b.texto}</span>
          </li>
        ))}
      </ul>
      {anotado ? (
        <p className="nota-resultado bien" role="status">¡Listo! Te avisamos cuando esté disponible.</p>
      ) : (
        <button type="button" className="boton pro-boton" onClick={() => setAnotado(true)}>Avisame cuando esté</button>
      )}
    </main>
  );
}
