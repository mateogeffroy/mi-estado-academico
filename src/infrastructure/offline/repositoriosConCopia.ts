// Repositorios que guardan primero en el dispositivo. Cada cambio queda en la
// lista de pendientes y se manda enseguida si hay red; si no, al volver. Las
// lecturas con red traen de la base (después de mandar lo pendiente) y
// actualizan la copia; sin red usan la copia. En los dos casos se le suma lo
// que todavía esté pendiente, así lo hecho sin conexión es lo que se ve.
import * as Sentry from '@sentry/nextjs';
import { SupabaseClient } from '@supabase/supabase-js';
import { CarrerasRepository } from '../../application/ports/CarrerasRepository';
import { EventosRepository } from '../../application/ports/EventosRepository';
import { ProgresoRepository } from '../../application/ports/ProgresoRepository';
import { DetalleMateria, DetallesMaterias, EstadoMateria, EventoAcademico, MateriasEstado } from '../../domain/entities/Progreso';
import { SupabaseCarrerasRepository } from '../supabase/SupabaseCarrerasRepository';
import { SupabaseEventosRepository } from '../supabase/SupabaseEventosRepository';
import { SupabaseProgresoRepository } from '../supabase/SupabaseProgresoRepository';
import { conCopia, esFallaDeRed, guardarCopia, leerCopia } from './copiaLocal';
import { aplicarAEventos, aplicarAProgreso, guardarPendientes, leerPendientes, Pendiente, sumar } from './pendientes';

type Progreso = { materias: MateriasEstado; detalles: DetallesMaterias };

const sinRed = () => typeof navigator !== 'undefined' && navigator.onLine === false;

// Lo que borra todo de una vez (reiniciar, quitar una carrera) necesita la
// base: sin conexión no hay forma de saber qué hay del otro lado.
function conRed() {
  if (sinRed()) throw new Error('Para esto necesitás conexión.');
}

export function crearRepositoriosConCopia(client: SupabaseClient) {
  const progreso = new SupabaseProgresoRepository(client);
  const eventos = new SupabaseEventosRepository(client);
  const carreras = new SupabaseCarrerasRepository(client);
  let enCurso: Promise<void> | null = null;
  let ultimoUsuario: string | null = null;

  async function enviar(userId: string, p: Pendiente) {
    if (p.tipo === 'materia') return progreso.guardarMateria(userId, p.id, p.estado, { ...p.detalle, eventos: [] });
    if (p.tipo === 'aprobada') return progreso.guardarMultiplesAprobadas(userId, [p.id]);
    if (p.tipo === 'evento-crear') return eventos.guardarEventoConId(userId, p.evento);
    if (p.tipo === 'evento-cambiar') return eventos.actualizarEvento(userId, p.id, p.cambios);
    return eventos.borrarEvento(userId, p.id);
  }

  // Manda lo pendiente en orden. Lo que llega a la base pasa a la copia y sale
  // de la lista. Sin red se corta y queda para la próxima. Si la base rechaza
  // un cambio, se descarta (reintentarlo no lo arreglaría) y se avisa.
  function sincronizar(userId: string): Promise<void> {
    ultimoUsuario = userId;
    if (sinRed()) return Promise.resolve();
    enCurso ??= (async () => {
      let rechazo: unknown = null;
      try {
        for (const p of leerPendientes(userId)) {
          let llego = true;
          try {
            await enviar(userId, p);
          } catch (e) {
            if (esFallaDeRed(e)) return;
            llego = false;
            rechazo ??= e;
            Sentry.captureException(e);
          }
          if (llego) {
            const prog = leerCopia<Progreso>(userId, 'progreso');
            if (prog) guardarCopia(userId, 'progreso', aplicarAProgreso(prog, [p]));
            const evs = leerCopia<EventoAcademico[]>(userId, 'eventos');
            if (evs) guardarCopia(userId, 'eventos', aplicarAEventos(evs, [p]));
          }
          // Solo se saca si no cambió mientras se mandaba (si cambió, va la versión nueva).
          guardarPendientes(userId, leerPendientes(userId).filter(x => JSON.stringify(x) !== JSON.stringify(p)));
        }
      } finally {
        enCurso = null;
      }
      if (rechazo) throw rechazo;
    })();
    return enCurso;
  }

  function encolar(userId: string, p: Pendiente) {
    guardarPendientes(userId, sumar(leerPendientes(userId), p));
    return sincronizar(userId);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { if (ultimoUsuario) sincronizar(ultimoUsuario).catch(() => {}); });
  }

  const progresoRepository: ProgresoRepository = {
    async obtenerProgreso(userId) {
      await sincronizar(userId).catch(() => {});
      const leido = await conCopia(userId, 'progreso', () => progreso.obtenerProgreso(userId));
      return aplicarAProgreso(leido, leerPendientes(userId));
    },
    guardarMateria(userId, materiaId: string, estado: EstadoMateria, detalle: DetalleMateria) {
      const { eventos: _eventos, ...sinEventos } = detalle; // los eventos viajan por su lado
      return encolar(userId, { tipo: 'materia', id: materiaId, estado, detalle: sinEventos });
    },
    async guardarMultiplesAprobadas(userId, materiaIds) {
      let lista = leerPendientes(userId);
      for (const id of materiaIds) lista = sumar(lista, { tipo: 'aprobada', id });
      guardarPendientes(userId, lista);
      return sincronizar(userId);
    },
    async borrarTodo(userId) {
      conRed();
      await progreso.borrarTodo(userId);
      guardarPendientes(userId, leerPendientes(userId).filter(p => p.tipo !== 'materia' && p.tipo !== 'aprobada'));
    },
    async borrarPorPrefijo(userId, prefijo) {
      conRed();
      const r = await progreso.borrarPorPrefijo(userId, prefijo);
      if (!r.error) guardarPendientes(userId, leerPendientes(userId).filter(p => !((p.tipo === 'materia' || p.tipo === 'aprobada') && p.id.startsWith(prefijo))));
      return r;
    },
  };

  const eventosRepository: EventosRepository = {
    async obtenerEventosDeUsuario(userId) {
      await sincronizar(userId).catch(() => {});
      const leidos = await conCopia(userId, 'eventos', () => eventos.obtenerEventosDeUsuario(userId));
      return aplicarAEventos(leidos, leerPendientes(userId));
    },
    async crearEvento(userId, evento) {
      const conId = { id: crypto.randomUUID(), ...evento };
      await encolar(userId, { tipo: 'evento-crear', id: conId.id, evento: conId });
      return conId;
    },
    borrarEvento: (userId, id) => encolar(userId, { tipo: 'evento-borrar', id }),
    actualizarEvento: (userId, id, cambios) => encolar(userId, { tipo: 'evento-cambiar', id, cambios }),
    async borrarTodo(userId) {
      conRed();
      await eventos.borrarTodo(userId);
      guardarPendientes(userId, leerPendientes(userId).filter(p => !p.tipo.startsWith('evento')));
    },
    async borrarPorPrefijo(userId, prefijo) {
      conRed();
      return eventos.borrarPorPrefijo(userId, prefijo);
    },
  };

  const carrerasRepository: CarrerasRepository = {
    obtenerCarrerasDeUsuario: (userId) => conCopia(userId, 'carreras', () => carreras.obtenerCarrerasDeUsuario(userId)),
    agregarCarrera: (userId, id) => { conRed(); return carreras.agregarCarrera(userId, id); },
    borrarCarrera: (userId, id) => { conRed(); return carreras.borrarCarrera(userId, id); },
  };

  return { progresoRepository, eventosRepository, carrerasRepository, sincronizar };
}
