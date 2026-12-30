'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as Sentry from '@sentry/nextjs';
import { CareerData } from '../domain/entities/Materia';
import { cargarPlanes, getCareerData, nombreCorto } from '../lib/catalogo/cliente';
import { UsuarioAutenticado } from '../application/ports/AuthPort';
import { DetalleMateria, DetallesMaterias, EstadisticasCarrera, MateriasEstado, detalleVacio } from '../domain/entities/Progreso';
import { calcularEstadisticas } from '../domain/services/calcularEstadisticas';
import { cargarEstadoAcademico, reevaluarParaCarrera } from '../application/useCases/cargarEstadoAcademico';
import { AccionMateria, actualizarDetalleMateria as actualizarDetalleMateriaUseCase, cambiarEstadoMateria as cambiarEstadoMateriaUseCase, marcarMultiplesAprobadas as marcarMultiplesAprobadasUseCase, reiniciarProgreso as reiniciarProgresoUseCase } from '../application/useCases/actualizarProgreso';
import { agregarCarrera as agregarCarreraUseCase, borrarCarrera as borrarCarreraUseCase } from '../application/useCases/gestionarCarreras';
import { authPort, carrerasRepository, eventosRepository, progresoRepository } from '../infrastructure/repositorios';
import MaintenanceScreen from '../components/MaintenanceScreen';

const STATS_INICIALES: EstadisticasCarrera = {
  aprobadas: 0, cursadas: 0, cursando: 0, porcentaje: 0, promedio: 0, totalMaterias: 0,
};

interface PlanContextType {
  materias: MateriasEstado;
  detalles: DetallesMaterias;
  stats: EstadisticasCarrera;
  user: UsuarioAutenticado | null;
  loading: boolean;
  error: string | null;
  careerId: string;
  careerData: CareerData;
  todasLasCarreras: string[];
  setCarreraActiva: (id: string) => void;
  agregarCarrera: (id: string) => Promise<void>;
  borrarCarrera: (id: string) => Promise<void>;
  cambiarEstadoMateria: (id: string, accion: AccionMateria) => Promise<void>;
  // Pasá una función para cambiar parte del detalle: se aplica sobre el
  // último estado, no sobre el del render (evita pisar guardados en vuelo).
  actualizarDetalleMateria: (id: string, cambio: DetalleMateria | ((actual: DetalleMateria) => DetalleMateria)) => Promise<void>;
  reiniciarProgreso: () => Promise<void>;
  marcarMultiplesAprobadas: (ids: string[]) => Promise<void>;
  limpiarError: () => void;
}

const PlanContext = createContext<PlanContextType | undefined>(undefined);

export function PlanProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const [careerId, setCareerId] = useState('');
  const [todasLasCarreras, setTodasLasCarreras] = useState<string[]>([]);
  const careerData = getCareerData(careerId);

  const [materias, setMaterias] = useState<MateriasEstado>({});
  const [detalles, setDetalles] = useState<DetallesMaterias>({});
  // Último estado conocido, más fresco que el del render: si una pantalla
  // guarda varias materias seguidas (confirmar el cuatrimestre), cada
  // llamada tiene que partir del resultado de la anterior y no del estado
  // con el que se renderizó, o la última pisa a las demás.
  const materiasRef = useRef(materias);
  const detallesRef = useRef(detalles);
  useEffect(() => { materiasRef.current = materias; }, [materias]);
  useEffect(() => { detallesRef.current = detalles; }, [detalles]);
  const [user, setUser] = useState<UsuarioAutenticado | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [sinPlanes, setSinPlanes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<EstadisticasCarrera>(STATS_INICIALES);

  // Cada caso de uso se envuelve en su propio span (op: "usecase") para que
  // en Sentry Performance las métricas RED queden agrupadas por operación de
  // negocio (ej. "usecase.cargarEstadoAcademico") en vez de por URL cruda de
  // Supabase; las llamadas HTTP que dispara cada uno cuelgan como hijas.
  const cargarDatosUsuario = async (userId: string) => Sentry.startSpan({ name: 'usecase.cargarEstadoAcademico', op: 'usecase' }, async () => {
    try {
      const activeIdGuardado = localStorage.getItem('active_career_id');
      const resultado = await cargarEstadoAcademico(userId, activeIdGuardado, {
        carrerasRepository, progresoRepository, eventosRepository, obtenerCareerData: getCareerData, cargarPlanes,
      });

      if (!resultado.tieneCarreras) {
        router.replace('/onboarding');
        return;
      }

      localStorage.setItem('active_career_id', resultado.careerIdActiva);
      setTodasLasCarreras(resultado.carreras);
      setCareerId(resultado.careerIdActiva);
      setMaterias(resultado.materias);
      setDetalles(resultado.detalles);
      setStats(calcularEstadisticas(resultado.materias, resultado.detalles, getCareerData(resultado.careerIdActiva)));
      if (resultado.planesConError.length) {
        Sentry.captureMessage(`Planes que no cargaron: ${resultado.planesConError.join(', ')}`, 'warning');
        setError(`No se pudo cargar el plan de ${resultado.planesConError.map(nombreCorto).join(', ')}. Recargá la página para reintentar; si sigue, podés quitar esa carrera desde tu perfil.`);
      }
      setLoading(false);
    } catch (e) {
      Sentry.captureException(e);
      if (e instanceof Error && e.message.startsWith('No se pudo cargar ningún plan')) setSinPlanes(true);
      setIsOffline(true);
    }
  });

  useEffect(() => {
    let isMounted = true;

    authPort.obtenerSesionActual().then((usuario) => {
      if (!isMounted) return;
      if (usuario) {
        setUser(usuario);
        // Solo el id: alcanza para correlacionar errores/traces de una misma
        // sesión en Sentry sin mandarle datos personales (mail, nombre).
        Sentry.setUser({ id: usuario.id });
        cargarDatosUsuario(usuario.id);
      } else {
        setLoading(false);
      }
    });

    const desuscribir = authPort.onCambioDeSesion((evento, usuario) => {
      if (!isMounted || !usuario) return;
      if (evento === 'SIGNED_IN' || evento === 'USER_UPDATED') {
        setUser((prevUser) => {
          if (prevUser?.id !== usuario.id) cargarDatosUsuario(usuario.id);
          return usuario;
        });
        Sentry.setUser({ id: usuario.id });
      }
    });

    return () => {
      isMounted = false;
      desuscribir();
    };
  }, []);

  const setCarreraActiva = (id: string) => {
    setCareerId(id);
    localStorage.setItem('active_career_id', id);
    const currentData = getCareerData(id);
    const { materias: materiasEvaluadas, stats: nuevasStats } = reevaluarParaCarrera(materias, detalles, currentData);
    setMaterias(materiasEvaluadas);
    setStats(nuevasStats);
  };

  const agregarCarrera = async (nuevaId: string) => {
    if (!user || todasLasCarreras.includes(nuevaId)) return;
    return Sentry.startSpan({ name: 'usecase.agregarCarrera', op: 'usecase' }, async () => {
      if ((await cargarPlanes([nuevaId])).length) throw new Error('No se pudo cargar el plan de esa carrera. Probá de nuevo en un rato.');
      const nuevasCarreras = await agregarCarreraUseCase(user.id, nuevaId, todasLasCarreras, carrerasRepository);
      setTodasLasCarreras(nuevasCarreras);
      setCarreraActiva(nuevaId);
    });
  };

  const borrarCarrera = async (idAEliminar: string) => {
    if (!user) return;
    try {
      await Sentry.startSpan({ name: 'usecase.borrarCarrera', op: 'usecase' }, async () => {
        const nuevasCarreras = await borrarCarreraUseCase(user.id, idAEliminar, todasLasCarreras, {
          carrerasRepository, progresoRepository, eventosRepository,
        });
        setTodasLasCarreras(nuevasCarreras);
        if (careerId === idAEliminar && nuevasCarreras.length > 0) {
          setCarreraActiva(nuevasCarreras[0]);
        }
      });
    } catch (e) {
      Sentry.captureException(e);
      setError(e instanceof Error ? e.message : 'No se pudo borrar la carrera.');
      throw e;
    }
  };

  const cambiarEstadoMateria = async (id: string, accion: AccionMateria) => {
    try {
      await Sentry.startSpan({ name: 'usecase.cambiarEstadoMateria', op: 'usecase', attributes: { materiaId: id, accion } }, async () => {
        const { materias: nuevasMaterias, stats: nuevasStats, detalles: nuevosDetalles } = await cambiarEstadoMateriaUseCase(
          user!.id, id, accion, materiasRef.current, detallesRef.current, careerData, progresoRepository
        );
        materiasRef.current = nuevasMaterias;
        setMaterias(nuevasMaterias);
        detallesRef.current = nuevosDetalles;
        setDetalles(nuevosDetalles);
        setStats(nuevasStats);
      });
    } catch (e) {
      Sentry.captureException(e);
      setError(e instanceof Error ? e.message : 'No se pudo guardar el cambio.');
    }
  };

  const actualizarDetalleMateria = async (id: string, cambio: DetalleMateria | ((actual: DetalleMateria) => DetalleMateria)) => {
    const info = typeof cambio === 'function' ? cambio(detallesRef.current[id] ?? detalleVacio()) : cambio;
    // Optimista en el ref: un segundo guardado que arranque antes de que este
    // termine ya parte de este cambio.
    detallesRef.current = { ...detallesRef.current, [id]: info };
    try {
      await Sentry.startSpan({ name: 'usecase.actualizarDetalleMateria', op: 'usecase', attributes: { materiaId: id } }, async () => {
        const { detalles: nuevosDetalles, stats: nuevasStats } = await actualizarDetalleMateriaUseCase(
          user!.id, id, info, materiasRef.current, detallesRef.current, careerData, progresoRepository
        );
        detallesRef.current = nuevosDetalles;
        setDetalles(nuevosDetalles);
        setStats(nuevasStats);
      });
    } catch (e) {
      Sentry.captureException(e);
      setError(e instanceof Error ? e.message : 'No se pudo guardar el cambio.');
    }
  };

  const marcarMultiplesAprobadas = async (ids: string[]) => {
    if (!user) return;
    try {
      await Sentry.startSpan({ name: 'usecase.marcarMultiplesAprobadas', op: 'usecase', attributes: { cantidad: ids.length } }, async () => {
        const { materias: nuevasMaterias, stats: nuevasStats } = await marcarMultiplesAprobadasUseCase(
          user.id, ids, materiasRef.current, detallesRef.current, careerData, progresoRepository
        );
        materiasRef.current = nuevasMaterias;
        setMaterias(nuevasMaterias);
        setStats(nuevasStats);
      });
    } catch (e) {
      Sentry.captureException(e);
      setError(e instanceof Error ? e.message : 'No se pudieron guardar las materias.');
    }
  };

  const reiniciarProgreso = async () => {
    if (!user) return;
    await Sentry.startSpan({ name: 'usecase.reiniciarProgreso', op: 'usecase' }, async () => {
      await reiniciarProgresoUseCase(user.id, progresoRepository, eventosRepository);
      setMaterias({});
      setDetalles({});
      cargarDatosUsuario(user.id);
    });
  };

  if (isOffline) return sinPlanes
    ? <MaintenanceScreen titulo="No se pudo cargar tu plan" texto="No pudimos traer el plan de estudios de tu carrera. Revisá tu conexión y reintentá." />
    : <MaintenanceScreen />;

  return (
    <PlanContext.Provider value={{
      materias, detalles, stats, user, loading, error, careerId, careerData, todasLasCarreras,
      setCarreraActiva, agregarCarrera, borrarCarrera, cambiarEstadoMateria, actualizarDetalleMateria,
      reiniciarProgreso, marcarMultiplesAprobadas, limpiarError: () => setError(null),
    }}>
      {children}
    </PlanContext.Provider>
  );
}

export const usePlan = () => {
  const context = useContext(PlanContext);
  if (!context) throw new Error('usePlan debe usarse dentro de PlanProvider');
  return context;
};
