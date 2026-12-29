'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '../../../src/lib/supabase';
import { useRouter } from 'next/navigation';
import { usePlan } from '../../../src/context/PlanContext';
import { authPort } from '../../../src/infrastructure/repositorios';
import GradeModal from '../../../src/components/GradeModal';
import ConfirmModal from '../../../src/components/ConfirmModal';
import Card from '../../../src/components/Card';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine } from 'recharts';
import Select from '../../../src/components/ui/Select';
import PanelLateral from '../../../src/components/materia/PanelLateral';
import { IconoMas } from '../../../src/components/ui/IconoCerrar';
import { aprobadasPorAnio, proyectarEgreso, ritmoAnual } from '../../../src/domain/services/proyeccion';
import { nombreLargo as nombreCarrera } from '../../../src/lib/catalogo/cliente';
import BuscadorCarrera from '../../../src/components/BuscadorCarrera';

export default function PerfilPage() {
  const router = useRouter();
  // Traemos las nuevas funciones del Contexto Multi-Carrera
  const { materias, stats, detalles, actualizarDetalleMateria, careerData, careerId, todasLasCarreras, agregarCarrera, setCarreraActiva, borrarCarrera, user } = usePlan();
  // Enlace al panel solo para quien figura en administradores (RLS: cada uno ve su fila).
  const [esAdmin, setEsAdmin] = useState(false);
  useEffect(() => {
    if (user) supabase.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle().then(({ data }) => setEsAdmin(!!data));
  }, [user]);
  const { ALL } = careerData;
  const restantes = Math.max(stats.totalMaterias - stats.aprobadas, 0);
  // Ritmo real: promedio de aprobadas por año en toda la carrera (por cuatrimestre, la mitad);
  // sin años cargados, las que cursás.
  const porAnio = aprobadasPorAnio(ALL.filter(m => materias[m.id] === 'aprobada' && !m.isElectivePlaceholder).map(m => ({ anio: detalles[m.id]?.anioAprobada, nota: detalles[m.id]?.notaFinal })), new Date());
  const anual = ritmoAnual(porAnio, new Date());
  const real = anual !== null;
  const ritmo = anual !== null ? anual / 2 : stats.cursando;
  const egreso = restantes > 0 ? proyectarEgreso(restantes, ritmo, new Date()) : null;

  const [isMounted, setIsMounted] = useState(false);
  const [chartWidth, setChartWidth] = useState(0);

  const [nombre, setNombre] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempNombre, setTempNombre] = useState('');
  
  // Estados para el selector de nueva carrera
  const [nuevaCarreraId, setNuevaCarreraId] = useState('');
  const [isAddingMode, setIsAddingMode] = useState(false);
  
  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);
  const [selectedMateria, setSelectedMateria] = useState<{ id: string; name: string } | null>(null);

  const [carreraABorrar, setCarreraABorrar] = useState<string | null>(null);

  // Historial académico: antes eran dos secciones apiladas siempre
  // visibles (lista larga + gráfico), mucho scroll para algo que se mira
  // por separado. Ahora es una sola sección con tabs, mismo patrón que las
  // tabs por año del plan de estudios.
  const [historialTab, setHistorialTab] = useState<'lista' | 'grafico'>('lista');
  const [ordenHistorial, setOrdenHistorial] = useState<'nivel' | 'aprobacion'>('nivel');
  const [ascendente, setAscendente] = useState(true);
  // Tocar el criterio activo invierte el sentido; uno nuevo arranca en su sentido natural.
  const ordenarPor = (criterio: 'nivel' | 'aprobacion') => {
    if (criterio === ordenHistorial) setAscendente(!ascendente);
    else { setOrdenHistorial(criterio); setAscendente(criterio === 'nivel'); }
  };

  useEffect(() => {
    setIsMounted(true);
    const fetchUserData = async () => {
      const usuario = await authPort.obtenerSesionActual();
      if (usuario) {
        setNombre(usuario.fullName);
        setTempNombre(usuario.fullName);
      }
    };
    fetchUserData();
  }, []);

  // #chart-container solo existe en el DOM cuando la tab "Evolución" está
  // abierta (antes la sección siempre estaba montada). Sin historialTab en
  // las deps, este efecto corría una sola vez al montar el componente, no
  // encontraba el container todavía y nunca más lo intentaba: el gráfico
  // se quedaba en el spinner para siempre.
  useEffect(() => {
    const container = document.getElementById('chart-container');
    if (!container) return;
    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) { setChartWidth(entry.contentRect.width); }
    });
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [isMounted, historialTab]);

  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);

  const handleSaveName = async () => {
    if (!tempNombre.trim()) return;
    await authPort.actualizarNombre(tempNombre);
    setNombre(tempNombre);
    setIsEditingName(false);
  };

  // Lógica: Inscribirse a una carrera (sin borrar nada)
  const handleInscribirse = async () => {
    if (!nuevaCarreraId || todasLasCarreras.includes(nuevaCarreraId)) {
      setErrorPerfil('Ya estás inscripto en esta carrera.');
      return;
    }
    setErrorPerfil(null);
    try {
      await agregarCarrera(nuevaCarreraId);
      setIsAddingMode(false);
    } catch (e) {
      setErrorPerfil(e instanceof Error ? e.message : 'No se pudo agregar la carrera.');
      setIsAddingMode(false);
    }
  };

  // El borrado en cascada (materias/eventos exclusivos + materias compartidas
  // de UTN si corresponde + la relación de carrera) vive en PlanContext.borrarCarrera,
  // que es la única fuente de verdad para esta lógica.
  const confirmarEliminarCarrera = async () => {
    if (!carreraABorrar) return;
    const idToBorrar = carreraABorrar;
    setCarreraABorrar(null);
    try {
      await borrarCarrera(idToBorrar);
    } catch (error) {
      console.error('Error en el borrado de la carrera:', error);
      setErrorPerfil('No pudimos completar el borrado de la carrera. Probá de nuevo en un momento.');
    }
  };

  const aprobadasOrdenadas = ALL.filter((s) =>
    materias[s.id] === 'aprobada' && !s.isElectivePlaceholder && s.id !== 'SEM' && s.id !== 'PPS'
  ).sort((a, b) => {
    const nivelA = a.level || 99;
    const nivelB = b.level || 99;
    if (nivelA !== nivelB) return nivelA - nivelB;
    const numA = parseInt(a.num || '') || parseInt(a.id) || 999;
    const numB = parseInt(b.num || '') || parseInt(b.id) || 999;
    return numA - numB;
  });

  // Por aprobación: mismo año, por nivel (sort estable); sin año, siempre al final.
  const anioDe = (id: string) => detalles[id]?.anioAprobada;
  const historialLista = ordenHistorial === 'nivel'
    ? (ascendente ? aprobadasOrdenadas : [...aprobadasOrdenadas].reverse())
    : [...aprobadasOrdenadas].sort((a, b) => {
        const x = anioDe(a.id), y = anioDe(b.id);
        if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
        return ascendente ? x - y : y - x;
      });
  const flecha = ascendente ? '↑' : '↓';

  // Por aprobación el gráfico va cronológico (sin año, al final); por nivel, como siempre.
  const ordenGrafico = ordenHistorial === 'nivel' ? aprobadasOrdenadas
    : [...aprobadasOrdenadas].sort((a, b) => (anioDe(a.id) ?? 9999) - (anioDe(b.id) ?? 9999));
  const materiasConNota = ordenGrafico.filter(m => detalles[m.id]?.notaFinal != null);
  let sumaAcumulada = 0;
  
  const dataGrafico = materiasConNota.map((m, index) => {
    const notaNumerica = Number(detalles[m.id].notaFinal) || 0; 
    sumaAcumulada += notaNumerica;
    const promedioHastaAca = sumaAcumulada / (index + 1);
    return {
      nombreCorto: m.name.length > 15 ? m.name.substring(0, 15) + '...' : m.name,
      nombreCompleto: m.name,
      i: index,
      anio: anioDe(m.id) ?? null,
      nota: notaNumerica,
      promedio: parseFloat(promedioHastaAca.toFixed(2))
    };
  }).filter(d => d.nota > 0); 

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ background: 'var(--panel)', border: '1px solid var(--border)', padding: '12px', borderRadius: '12px', boxShadow: '0 10px 20px rgba(0,0,0,0.15)' }}>
          <p style={{ color: 'var(--text-strong)', fontWeight: 'bold', margin: '0 0 8px 0', fontSize: '0.9rem' }}>{payload[0].payload.nombreCompleto}{payload[0].payload.anio && <span style={{ color: 'var(--muted)', fontWeight: 500 }}> · {payload[0].payload.anio}</span>}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ color: 'var(--estado-cursando)', fontSize: '0.85rem', fontWeight: 'bold' }}>Promedio acumulado: {payload[0].value}</span>
            <span style={{ color: 'var(--success)', fontSize: '0.85rem' }}>Nota de la materia: {payload[1].value}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <style>{`
        .recharts-wrapper * { max-width: none !important; }
        .recharts-wrapper, .recharts-surface { outline: none !important; }
        @media (max-width: 600px) { .stars-container { display: none !important; } }

        /* Historial académico: antes "Materias Aprobadas" y "Evolución"
           eran dos secciones separadas, siempre las dos abiertas, con el
           promedio escondido al pie de la lista. Ahora es una sola sección
           con tabs (mismo patrón que las tabs por año del plan) y el
           promedio arriba, a la vista siempre. */
        .historial-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
        .historial-promedio { display: flex; align-items: baseline; gap: 8px; }
        .historial-promedio-val { font-size: 1.8rem; font-weight: 900; color: var(--text-strong); font-variant-numeric: tabular-nums; }
        .historial-promedio-label { font-size: 0.75rem; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; font-weight: bold; }
        .historial-tabs { display: flex; gap: 8px; margin-bottom: 20px; }
        .historial-tab { padding: 8px 16px; border-radius: 10px; border: 1.5px solid var(--border); background: transparent; color: var(--muted); font-weight: bold; font-size: 0.85rem; cursor: pointer; transition: all 0.15s; }
        .historial-orden { margin-left: auto; display: flex; align-items: center; gap: 6px; font-size: 0.8rem; color: var(--muted); }
        .historial-orden .historial-tab { padding: 6px 12px; font-size: 0.8rem; }
        .historial-anio { flex-shrink: 0; font-size: 0.75rem; font-weight: 600; padding: 2px 8px; border-radius: 99px; color: var(--aprobada); background: color-mix(in srgb, var(--aprobada) 12%, transparent); white-space: nowrap; }
        .historial-anios { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 12px; color: var(--muted); font-size: 0.9rem; }
        .historial-anios ul { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 8px; }
        .historial-anios li { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 10px; background: var(--panel-2); font-size: 0.8rem; }
        .historial-anios-anio { color: var(--text-strong); font-weight: 700; font-size: 0.95rem; }
        .historial-anios-prom { color: var(--aprobada); }
        .historial-anios strong { color: var(--text-strong); }
        .historial-tab.active { border-color: var(--cursando); color: var(--cursando); background: color-mix(in srgb, var(--cursando) 10%, transparent); }
      `}</style>

      <main className="pantalla">
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {errorPerfil && <p role="alert" className="ui-error">{errorPerfil}</p>}

          <header className="perfil-cabecera">
            <h1 className="logo">Mi <span>perfil</span></h1>
            <p className="perfil-nombre">
              {nombre}
              <button type="button" className="perfil-editar" aria-label="Editar nombre" onClick={() => { setTempNombre(nombre); setIsEditingName(true); }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
              </button>
            </p>
            {esAdmin && <Link href="/admin" className="ui-link">Administración</Link>}
          </header>

          {isEditingName && (
            <PanelLateral ariaLabel="Editar nombre" onCerrar={() => setIsEditingName(false)}>
              <form className="md" onSubmit={e => { e.preventDefault(); handleSaveName(); }}>
                <h2 className="md-titulo">Editar nombre</h2>
                <label className="campo">
                  <span className="etiqueta">Nombre</span>
                  <input className="ui-field" value={tempNombre} onChange={e => setTempNombre(e.target.value)} autoFocus />
                </label>
                <div className="md-acciones">
                  <button type="button" className="boton secundario" onClick={() => setIsEditingName(false)}>Cancelar</button>
                  <button type="submit" className="boton" disabled={!tempNombre.trim()}>Guardar</button>
                </div>
              </form>
            </PanelLateral>
          )}

          <section className="panel perfil-resumen" aria-label="Resumen de tu carrera">
            <div className="perfil-stats">
              <div><span className="perfil-stat-val num">{stats.aprobadas}</span><span className="etiqueta">Aprobadas</span></div>
              <div><span className="perfil-stat-val num">{stats.cursadas}</span><span className="etiqueta">Cursadas</span></div>
              <div><span className="perfil-stat-val num">{stats.cursando}</span><span className="etiqueta">Cursando</span></div>
              <div><span className="perfil-stat-val num">{stats.porcentaje}%</span><span className="etiqueta">Avance</span></div>
              <div><span className="perfil-stat-val num">{stats.promedio || '—'}</span><span className="etiqueta">Promedio</span></div>
            </div>
            <p className="perfil-proyeccion">
              {egreso
                ? <>Si mantenés {real ? 'tu ritmo promedio' : 'este ritmo'} (<span className="num">{Number((anual ?? ritmo).toFixed(1)).toLocaleString('es-AR')}</span> {real ? 'aprobadas por año' : 'materias por cuatrimestre'}), te recibís en el <strong><span className="num">{egreso.cuatri}</span>º cuatrimestre de <span className="num">{egreso.anio}</span></strong>.</>
                : restantes === 0 ? '¡Ya aprobaste todas las materias del plan!' : <>Elegí qué cursar en <Link href="/cuatrimestre" className="ui-link">Cuatrimestre</Link> para ver cuándo te recibís.</>}
            </p>
          </section>

          {isAddingMode && (
            <PanelLateral ariaLabel="Agregar carrera" onCerrar={() => setIsAddingMode(false)}>
              <div className="md">
                <h2 className="md-titulo">Agregar carrera</h2>
                <div className="campo">
                  <span className="etiqueta">Facultad y carrera</span>
                  <BuscadorCarrera valor={nuevaCarreraId} onElegir={setNuevaCarreraId} deshabilitados={todasLasCarreras} />
                </div>
                <div className="md-acciones">
                  <button type="button" className="boton secundario" onClick={() => setIsAddingMode(false)}>Cancelar</button>
                  {/* Recién aparece al elegir una carrera: antes no hay nada que confirmar. */}
                  {nuevaCarreraId && !todasLasCarreras.includes(nuevaCarreraId) && (
                    <button type="button" className="boton" onClick={handleInscribirse}>Confirmar inscripción</button>
                  )}
                </div>
              </div>
            </PanelLateral>
          )}


          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>

            <Card style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px', marginBottom: '20px' }}>
                <h3 style={{ color: 'var(--text-strong)', margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--cursando)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                  Mis Carreras
                </h3>
                
                <button type="button" onClick={() => { setNuevaCarreraId(''); setIsAddingMode(true); }} className="boton secundario">
                  <IconoMas /> Agregar carrera
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {todasLasCarreras.map(id => (
                  <div key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: id === careerId ? 'var(--glass-bg)' : 'transparent', border: `1px solid ${id === careerId ? 'var(--cursando)' : 'var(--border)'}`, borderRadius: '12px', transition: 'all 0.2s' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: 'var(--text-strong)', fontWeight: 'bold', fontSize: '0.95rem' }}>
                        {nombreCarrera(id)}
                      </span>
                      {id === careerId && <span style={{ color: 'var(--cursando)', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Plan Activo</span>}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {id !== careerId && (
                        <button onClick={() => setCarreraActiva(id)} className="btn-secondary" style={{ background: 'transparent', padding: '6px 12px', fontSize: '0.8rem' }}>
                          Cambiar a esta
                        </button>
                      )}
                      
                      {/* El borrado en cascada corre en PlanContext.borrarCarrera, ver confirmarEliminarCarrera */}
                      {todasLasCarreras.length > 1 && (
                        <button
                          onClick={() => setCarreraABorrar(id)}
                          style={{ background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', color: 'var(--danger)', padding: '6px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                          aria-label={`Desanotarse de ${nombreCarrera(id)}`}
                          onMouseOver={e => { e.currentTarget.style.background = 'var(--danger)'; e.currentTarget.style.color = '#fff'; }}
                          onMouseOut={e => { e.currentTarget.style.background = 'var(--danger-soft)'; e.currentTarget.style.color = 'var(--danger)'; }}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                        </button>
                      )}
                    </div>
                  </div>
                ))}

              </div>
            </Card>

            <Card style={{ width: '100%' }}>
              <div className="historial-header">
                <h3 style={{ color: 'var(--text-strong)', margin: 0, fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--aprobada)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  Historial académico
                </h3>
                <div className="historial-promedio">
                  <span className="historial-promedio-val">{stats.promedio}</span>
                  <span className="historial-promedio-label">Promedio</span>
                </div>
              </div>

              <div className="historial-tabs">
                <button
                  type="button"
                  className={`historial-tab ${historialTab === 'lista' ? 'active' : ''}`}
                  onClick={() => setHistorialTab('lista')}
                >
                  Materias ({aprobadasOrdenadas.length})
                </button>
                <button
                  type="button"
                  className={`historial-tab ${historialTab === 'grafico' ? 'active' : ''}`}
                  onClick={() => setHistorialTab('grafico')}
                >
                  Evolución
                </button>
                {aprobadasOrdenadas.length > 1 && (
                  <div className="historial-orden" role="group" aria-label="Ordenar materias">
                    <span>Ordenar por</span>
                    <button type="button" className={`historial-tab ${ordenHistorial === 'nivel' ? 'active' : ''}`} aria-pressed={ordenHistorial === 'nivel'} onClick={() => historialTab === 'lista' ? ordenarPor('nivel') : setOrdenHistorial('nivel')}>Nivel{historialTab === 'lista' && ordenHistorial === 'nivel' && ` ${flecha}`}</button>
                    <button type="button" className={`historial-tab ${ordenHistorial === 'aprobacion' ? 'active' : ''}`} aria-pressed={ordenHistorial === 'aprobacion'} onClick={() => historialTab === 'lista' ? ordenarPor('aprobacion') : setOrdenHistorial('aprobacion')}>Aprobación{historialTab === 'lista' && ordenHistorial === 'aprobacion' && ` ${flecha}`}</button>
                  </div>
                )}
              </div>

              {historialTab === 'lista' ? (
                aprobadasOrdenadas.length === 0 ? (
                  <p style={{ color: 'var(--muted)', textAlign: 'center', fontStyle: 'italic', padding: '20px' }}>Todavía no tenés materias aprobadas en esta carrera.</p>
                ) : (
                  <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '5px' }} className="custom-scrollbar">
                    {historialLista.map(m => (
                      <div key={m.id} className="list-row" style={{ cursor: 'pointer', padding: '12px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => { setSelectedMateria({ id: m.id, name: m.name }); setIsGradeModalOpen(true); }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                          <span style={{ color: 'var(--muted)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>Nivel {m.level || '-'}</span>
                          <span style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.name}</span>
                          <span style={{ color: detalles[m.id]?.notaFinal ? 'var(--aprobada)' : 'var(--muted)', fontSize: '0.9rem', fontWeight: 'bold', flexShrink: 0, fontVariantNumeric: 'tabular-nums', paddingLeft: '4px' }}>
                            {detalles[m.id]?.notaFinal ? `Nota: ${detalles[m.id].notaFinal}` : 'Sin nota'}
                          </span>
                          {!!detalles[m.id]?.anioAprobada && <span className="historial-anio">Aprobada <span className="num">{detalles[m.id].anioAprobada}</span></span>}
                        </div>
                        {!!detalles[m.id]?.dificultad && (
                          <div className="stars-container" style={{ display: 'flex', gap: '2px', marginLeft: '15px', flexShrink: 0 }}>
                            {[...Array(5)].map((_, i) => {
                              const dificultad = detalles[m.id].dificultad ?? 0;
                              return (
                                <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i < dificultad ? "var(--cursada)" : "none"} stroke={i < dificultad ? "var(--cursada)" : "var(--muted)"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                </svg>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              ) : (<>
                {dataGrafico.length < 2 ? (
                  <div style={{ padding: '30px 20px', textAlign: 'center', color: 'var(--muted)', background: 'var(--glass-bg)', borderRadius: '12px', border: '1px dashed var(--border)' }}>
                    Necesitás cargar notas en al menos 2 materias para ver tu gráfico de evolución en este plan.
                  </div>
                ) : (
                  <div id="chart-container" style={{ width: '100%', height: '350px', position: 'relative' }}>
                    {isMounted && chartWidth > 0 ? (
                      <LineChart style={{ userSelect: 'none' }} width={chartWidth} height={350} data={dataGrafico} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis dataKey="i" type={'number'} domain={[-0.5, dataGrafico.length - 0.5]} stroke="var(--muted)" tick={false} tickLine={false} axisLine={false} tickMargin={10} />
                        <YAxis domain={[1, 10]} ticks={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} stroke="var(--muted)" fontSize={11} tickLine={false} axisLine={false} />
                        {ordenHistorial === 'aprobacion' && dataGrafico.filter((d, k) => k === 0 || d.anio !== dataGrafico[k - 1].anio).map(d => (
                          <ReferenceLine key={d.i} x={d.i - 0.5} stroke="var(--label)" label={{ value: d.anio ?? 'Sin año', position: 'insideTopLeft', fill: 'var(--muted)', fontSize: 11 }} />
                        ))}
                        <Tooltip content={<CustomTooltip />} cursor={{ stroke: 'var(--border)', strokeWidth: 1, strokeDasharray: '4 4' }} />
                        <Line type="monotone" dataKey="promedio" name="Promedio Histórico" stroke="var(--estado-cursando)" strokeWidth={3} dot={{ r: 4, fill: 'var(--estado-cursando)', strokeWidth: 2, stroke: 'var(--panel)' }} activeDot={{ r: 6, strokeWidth: 0 }} />
                        <Line type="monotone" dataKey="nota" name="Nota de la Materia" stroke="var(--success)" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3, fill: 'var(--success)', strokeWidth: 0 }} activeDot={{ r: 5, fill: 'var(--success)', strokeWidth: 0 }} />
                      </LineChart>
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="spinner" style={{ width: '30px', height: '30px', border: '3px solid var(--border)', borderTopColor: 'var(--cursando)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                      </div>
                    )}
                  </div>
                )}
                {ordenHistorial === 'aprobacion' && porAnio.length > 0 && (
                  <div className="historial-anios">
                    <ul>
                      {porAnio.map(a => (
                        <li key={a.anio}>
                          <span className="num historial-anios-anio">{a.anio}</span>
                          <span><span className="num">{a.cantidad}</span> {a.cantidad === 1 ? 'materia' : 'materias'}</span>
                          <span className="historial-anios-prom">{a.promedio ? <>prom. <span className="num">{a.promedio.toFixed(2).replace('.', ',')}</span></> : 'sin notas'}</span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      En promedio aprobás <strong className="num">{Number(anual!.toFixed(1)).toLocaleString('es-AR')}</strong> materias por año.
                      {egreso && <> Te {restantes === 1 ? 'queda' : 'quedan'} <span className="num">{restantes}</span>: a ese ritmo te recibís en el <strong><span className="num">{egreso.cuatri}</span>º cuatrimestre de <span className="num">{egreso.anio}</span></strong>.</>}
                    </p>
                  </div>
                )}
              </>)}
            </Card>

          </div>
        </div>

        <GradeModal 
          isOpen={isGradeModalOpen} 
          onClose={() => setIsGradeModalOpen(false)} 
          materiaName={selectedMateria?.name || ''} 
          initialNota={selectedMateria ? detalles[selectedMateria?.id]?.notaFinal : null}
          initialDificultad={selectedMateria ? detalles[selectedMateria?.id]?.dificultad : null}
          initialAnio={selectedMateria ? detalles[selectedMateria.id]?.anioAprobada : null}
          onSubmit={(nota, dificultad, anio) => { 
            if (selectedMateria) { 
              actualizarDetalleMateria(selectedMateria.id, d => ({ ...d, notaFinal: nota, dificultad, anioAprobada: anio })); 
            } 
          }}
        />

        <ConfirmModal
          isOpen={carreraABorrar !== null}
          title="Desanotarse de la carrera"
          message={carreraABorrar ? `¿Seguro que querés desanotarte de ${nombreCarrera(carreraABorrar)}? Esto borrará tus datos exclusivos de esta carrera.` : ''}
          confirmText="Sí, desanotarme"
          isDanger
          onConfirm={confirmarEliminarCarrera}
          onCancel={() => setCarreraABorrar(null)}
        />
      </main>
    </>
  );
}