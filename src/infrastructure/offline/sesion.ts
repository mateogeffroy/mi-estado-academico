import { Session, SupabaseClient } from '@supabase/supabase-js';
import { esFallaDeRed } from './copiaLocal';

// La sesión dura una hora; después Supabase la renueva por red. Sin conexión
// no puede: reintenta durante ~30 s y después devuelve null, aunque la sesión
// guardada sigue ahí (no la borra en fallas de red). Sin red se usa directo la
// guardada para mostrar la app con la copia local; al volver la red, Supabase
// la renueva solo.
export async function leerSesion(client: SupabaseClient): Promise<Session | null> {
  if (navigator.onLine !== false) {
    const { data, error } = await client.auth.getSession();
    if (data.session || !error || !esFallaDeRed(error)) return data.session;
  }
  const storageKey = (client.auth as unknown as { storageKey: string }).storageKey;
  try {
    const guardada = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as Session | null;
    return guardada?.user ? guardada : null;
  } catch {
    return null;
  }
}
