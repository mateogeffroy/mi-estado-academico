'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../../src/lib/supabase';
import LogoIcono from '../../../src/components/shell/LogoIcono';
import BuscadorCarrera from '../../../src/components/BuscadorCarrera';

export default function OnboardingPage() {
  const [nombre, setNombre] = useState('');
  const [carreraId, setCarreraId] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const nombreGoogle = session?.user?.user_metadata?.full_name;
      if (nombreGoogle) setNombre(nombreGoogle);
    });
  }, []);

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Ingresá tu nombre o apodo.');
      return;
    }
    if (!carreraId) {
      setError('Elegí tu facultad y tu carrera.');
      return;
    }
    setGuardando(true);
    setError(null);

    const { data, error: errorPerfil } = await supabase.auth.updateUser({ data: { full_name: nombre.trim(), carrera_id: carreraId } });
    if (errorPerfil) {
      setError(errorPerfil.message);
      setGuardando(false);
      return;
    }
    if (data?.user) {
      await supabase.from('usuario_carreras').insert({ user_id: data.user.id, carrera_id: carreraId });
    }
    // Recarga completa para que el contexto lea la carrera nueva.
    window.location.href = '/';
  };

  return (
    <main className="onboarding">
      <div className="panel login-card">
        <LogoIcono size={48} />
        <div className="login-card-cabecera">
          <h1>¡Ya casi estamos!</h1>
          <p className="login-sub">Contanos quién sos y qué cursás para armar tu plan.</p>
        </div>

        <form className="md-form" onSubmit={guardar}>
          <label className="campo">
            <span className="etiqueta">¿Cómo te llamás?</span>
            <input className="ui-field" placeholder="Tu nombre o apodo" value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="given-name" />
          </label>
          <div className="campo">
            <span className="etiqueta">¿Dónde estudiás?</span>
            <BuscadorCarrera valor={carreraId} onElegir={setCarreraId} />
          </div>
          {error && <p role="alert" className="ui-error">{error}</p>}
          <button type="submit" className="boton login-enviar" disabled={guardando || !carreraId}>{guardando ? 'Guardando…' : 'Empezar'}</button>
        </form>
        <p className="login-sub">Podés sumar otras carreras después, desde tu perfil.</p>
      </div>
    </main>
  );
}
