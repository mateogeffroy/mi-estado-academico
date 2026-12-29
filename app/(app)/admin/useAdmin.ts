'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../src/lib/supabase';
import { usePlan } from '../../../src/context/PlanContext';

// Rol en el panel: 'super' (facultad_id null) o el id de la facultad que
// administra. Sin fila en administradores, vuelve al inicio. Los permisos de
// verdad los pone RLS en la base; esto solo decide qué se muestra.
export function useAdmin(): { rol: 'super' | string | null; cargando: boolean } {
  const { user } = usePlan();
  const router = useRouter();
  const [estado, setEstado] = useState<{ rol: 'super' | string | null; cargando: boolean }>({ rol: null, cargando: true });
  useEffect(() => {
    if (!user) return;
    supabase.from('administradores').select('facultad_id').eq('user_id', user.id).maybeSingle().then(({ data }) => {
      if (!data) { router.replace('/'); return; }
      setEstado({ rol: data.facultad_id ?? 'super', cargando: false });
    });
  }, [user, router]);
  return estado;
}
