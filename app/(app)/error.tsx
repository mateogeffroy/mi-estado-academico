'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import Link from 'next/link';

// Boundary de errores para todo lo que cuelga del layout raíz (que sí se
// sigue renderizando alrededor de esto, con header/nav intactos).
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="pantalla error-pantalla">
      <h1 className="logo">Algo salió <span>mal</span></h1>
      <p className="pantalla-sub">Ya quedó registrado el error. Podés intentar de nuevo o volver al inicio.</p>
      <div className="md-acciones">
        <Link href="/" className="boton secundario">Volver al inicio</Link>
        <button type="button" className="boton" onClick={() => reset()}>Reintentar</button>
      </div>
    </main>
  );
}
