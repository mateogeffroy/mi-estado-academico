import { SupabaseClient } from '@supabase/supabase-js';
import { EventosRepository } from '../../application/ports/EventosRepository';
import { EventoAcademico, TipoEvento } from '../../domain/entities/Progreso';
import { normalizarTipoEvento } from '../../domain/services/eventos';

interface FilaUsuarioEvento {
  id: string;
  materia_id: string;
  nombre: string;
  tipo: string;
  fecha: string;
  hora: string | null;
  nota: number | string | null;
}

// La columna `tipo` es el enum de Postgres `evento_tipo`, con los nombres que
// usaba la app original ('Parcial', 'Trabajo Práctico', ...). Se escribe con
// esos nombres para que main siga leyendo sus eventos igual; al leer,
// normalizarTipoEvento los traduce al tipo cerrado de la app.
const TIPO_EN_BASE: Record<TipoEvento, string> = {
  parcial: 'Parcial',
  final: 'Final',
  recuperatorio: 'Recuperatorio',
  entrega: 'Trabajo Práctico',
  otro: 'Otro',
};

export function tipoEnBase(tipo: TipoEvento): string {
  return TIPO_EN_BASE[tipo];
}

function aEventoAcademico(fila: FilaUsuarioEvento): EventoAcademico {
  return {
    id: fila.id,
    materiaId: fila.materia_id,
    nombre: fila.nombre,
    tipo: normalizarTipoEvento(fila.tipo),
    fecha: fila.fecha,
    // Postgres devuelve `time` como HH:MM:SS y `numeric` como string.
    hora: fila.hora ? fila.hora.slice(0, 5) : null,
    nota: fila.nota == null ? null : Number(fila.nota),
  };
}

export class SupabaseEventosRepository implements EventosRepository {
  constructor(private readonly client: SupabaseClient) {}

  async obtenerEventosDeUsuario(userId: string): Promise<EventoAcademico[]> {
    const { data, error } = await this.client
      .from('usuario_eventos')
      .select('id, materia_id, nombre, tipo, fecha, hora, nota')
      .eq('user_id', userId);
    if (error) throw new Error(`No se pudieron cargar los eventos: ${error.message}`);
    return (data as FilaUsuarioEvento[] | null ?? []).map(aEventoAcademico);
  }

  async crearEvento(userId: string, evento: Omit<EventoAcademico, 'id'>): Promise<EventoAcademico> {
    // El id se genera del lado del cliente porque la tabla existente no
    // tiene un default de servidor (ver ARCHITECTURE.md).
    const conId = { id: crypto.randomUUID(), ...evento };
    await this.guardarEventoConId(userId, conId);
    return conId;
  }

  // Upsert por id: mandarlo dos veces (un reintento sin conexión) no lo duplica.
  async guardarEventoConId(userId: string, evento: EventoAcademico): Promise<void> {
    const { error } = await this.client.from('usuario_eventos').upsert({
      id: evento.id,
      user_id: userId,
      materia_id: evento.materiaId,
      nombre: evento.nombre,
      tipo: tipoEnBase(evento.tipo),
      fecha: evento.fecha,
      hora: evento.hora,
      nota: evento.nota,
    });
    if (error) throw new Error(`No se pudo agendar el evento: ${error.message}`);
  }

  async borrarEvento(userId: string, eventoId: string): Promise<void> {
    const { error } = await this.client.from('usuario_eventos').delete().eq('id', eventoId).eq('user_id', userId);
    if (error) throw new Error(`No se pudo borrar el evento: ${error.message}`);
  }

  async actualizarEvento(userId: string, eventoId: string, cambios: Partial<Omit<EventoAcademico, 'id' | 'materiaId'>>): Promise<void> {
    const { error } = await this.client
      .from('usuario_eventos')
      .update(cambios.tipo ? { ...cambios, tipo: tipoEnBase(cambios.tipo) } : cambios)
      .eq('id', eventoId)
      .eq('user_id', userId);
    if (error) throw new Error(`No se pudo actualizar el evento: ${error.message}`);
  }

  async borrarTodo(userId: string): Promise<void> {
    const { error } = await this.client.from('usuario_eventos').delete().eq('user_id', userId);
    if (error) throw new Error(`No se pudieron borrar los eventos: ${error.message}`);
  }

  async borrarPorPrefijo(userId: string, prefijo: string): Promise<{ error: string | null }> {
    const { error } = await this.client
      .from('usuario_eventos')
      .delete()
      .eq('user_id', userId)
      .like('materia_id', `${prefijo}%`);
    return { error: error?.message ?? null };
  }
}
