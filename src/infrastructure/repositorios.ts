// Punto único de composición: instancia los adaptadores concretos y los
// expone ya armados. Los casos de uso y componentes importan desde acá en
// vez de construir un repositorio Supabase en cada lugar que lo necesita.
import { supabase } from '../lib/supabase';
import { SupabaseDificultadRepository } from './supabase/SupabaseDificultadRepository';
import { SupabaseAuthAdapter } from './supabase/SupabaseAuthAdapter';
import { HttpFeedbackAdapter } from './http/HttpFeedbackAdapter';
import { crearRepositoriosConCopia } from './offline/repositoriosConCopia';

export const { progresoRepository, carrerasRepository, eventosRepository } = crearRepositoriosConCopia(supabase);
export const dificultadRepository = new SupabaseDificultadRepository(supabase);
export const authPort = new SupabaseAuthAdapter(supabase);
export const feedbackPort = new HttpFeedbackAdapter();
