// Punto único de composición: instancia los adaptadores concretos y los
// expone ya armados. Los casos de uso y componentes importan desde acá en
// vez de construir un repositorio Supabase en cada lugar que lo necesita.
import { supabase } from '../lib/supabase';
import { SupabaseDificultadRepository } from './supabase/SupabaseDificultadRepository';
import { SupabaseAuthAdapter } from './supabase/SupabaseAuthAdapter';
import { HttpFeedbackAdapter } from './http/HttpFeedbackAdapter';
import { CarrerasConCopia, EventosConCopia, ProgresoConCopia } from './offline/repositoriosConCopia';

export const progresoRepository = new ProgresoConCopia(supabase);
export const carrerasRepository = new CarrerasConCopia(supabase);
export const eventosRepository = new EventosConCopia(supabase);
export const dificultadRepository = new SupabaseDificultadRepository(supabase);
export const authPort = new SupabaseAuthAdapter(supabase);
export const feedbackPort = new HttpFeedbackAdapter();
