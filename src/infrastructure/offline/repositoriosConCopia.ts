// Las lecturas del usuario con copia local: con red traen de la base y
// actualizan la copia; sin red devuelven la última copia (ver copiaLocal.ts).
import { SupabaseProgresoRepository } from '../supabase/SupabaseProgresoRepository';
import { SupabaseCarrerasRepository } from '../supabase/SupabaseCarrerasRepository';
import { SupabaseEventosRepository } from '../supabase/SupabaseEventosRepository';
import { conCopia } from './copiaLocal';

export class ProgresoConCopia extends SupabaseProgresoRepository {
  obtenerProgreso(userId: string) { return conCopia(userId, 'progreso', () => super.obtenerProgreso(userId)); }
}

export class CarrerasConCopia extends SupabaseCarrerasRepository {
  obtenerCarrerasDeUsuario(userId: string) { return conCopia(userId, 'carreras', () => super.obtenerCarrerasDeUsuario(userId)); }
}

export class EventosConCopia extends SupabaseEventosRepository {
  obtenerEventosDeUsuario(userId: string) { return conCopia(userId, 'eventos', () => super.obtenerEventosDeUsuario(userId)); }
}
