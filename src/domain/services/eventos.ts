import { TipoEvento } from '../entities/Progreso';

export const ETIQUETA_TIPO: Record<TipoEvento, string> = {
  parcial: 'Parcial',
  final: 'Final',
  recuperatorio: 'Recuperatorio',
  entrega: 'Entrega',
  otro: 'Otro',
};

// Los eventos viejos tienen el tipo como texto libre ('Parcial',
// 'Trabajo Práctico', 'Exposición'...). La migración 20261209120000 los
// pasa al tipo cerrado; esto es la misma regla del lado de la app, por si
// la migración todavía no corrió.
export function normalizarTipoEvento(raw: string): TipoEvento {
  const t = (raw ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  if (t.startsWith('parcial')) return 'parcial';
  if (t.startsWith('final')) return 'final';
  if (t.startsWith('recup')) return 'recuperatorio';
  if (t.startsWith('trabajo') || t === 'tp' || t.startsWith('entrega')) return 'entrega';
  return 'otro';
}

export function esExamen(tipo: TipoEvento): boolean {
  return tipo === 'parcial' || tipo === 'final' || tipo === 'recuperatorio';
}
