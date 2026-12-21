'use client';

import React, { useCallback, useState } from 'react';
import { usePlan } from '../../../src/context/PlanContext';
import { AccionMateria } from '../../../src/application/useCases/actualizarProgreso';
import { Materia } from '../../../src/domain/entities/Materia';
import { EstadoMateria } from '../../../src/domain/entities/Progreso';
import ConfirmModal from '../../../src/components/ConfirmModal';
import SimuladorDestrabe from '../../../src/components/plan/SimuladorDestrabe';
import PlanAnios from '../../../src/components/plan/PlanAnios';
import PanelLateral from '../../../src/components/materia/PanelLateral';
import MateriaDetailModal from '../../../src/components/MateriaDetailModal';
import ComisionesMateria from '../../../src/components/materia/ComisionesMateria';
import { carreraDeComision, carreraPropia } from '../../../src/domain/services/comisiones';
import GradeModal from '../../../src/components/GradeModal';
import Select from '../../../src/components/ui/Select';
import { NOMBRES_CARRERAS } from '../../../src/lib/data/registry';

const TAB_STORAGE_KEY = 'plan_ultima_tab';

export default function PlanDeEstudios() {
  const { materias, detalles, cambiarEstadoMateria, actualizarDetalleMateria, reiniciarProgreso, marcarMultiplesAprobadas, stats, careerData, todasLasCarreras, careerId, setCarreraActiva } = usePlan();
  const { SUBJECTS } = careerData;

  // Un solo punto de entrada para ver/editar una materia: reemplaza el
  // combo previo de click=aprobar, click derecho/long-press=menú flotante y
  // tooltip por hover, que en mobile no tenía ninguna pista visual de que
  // existiera. Ahora cualquier click (incluso en bloqueadas o electivas)
  // abre este modal con correlativas, acciones y qué destraba.
  const [selectedSubject, setSelectedSubject] = useState<Materia | null>(null);
  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);
  const [blockedShake, setBlockedShake] = useState<string | null>(null);

  const [isSimuladorOpen, setIsSimuladorOpen] = useState(false);
  const cerrarSimulador = useCallback(() => setIsSimuladorOpen(false), []);



  const [modalConfig, setModalConfig] = useState({
    isOpen: false,
    title: '',
    message: '' as React.ReactNode,
    confirmText: 'Confirmar',
    isDanger: false,
    onConfirm: () => {}
  });

  const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

  const obtenerEstado = (subject: any): EstadoMateria => {
    // Una cursada que se recursa se ve como cursando (ver estadosVisibles).
    let estado = materias[subject.id] === 'cursada' && detalles[subject.id]?.recursando ? 'cursando' : materias[subject.id];
    if (!estado) estado = (subject.level === 1 || subject.isElective || subject.isElectivePlaceholder) ? 'available' : 'disabled';
    return estado;
  };

  const marcarNivel = (lvl: number) => {
    const obligatorias = SUBJECTS.filter((s: any) =>
      s.level === lvl && !s.isElective && !s.isElectivePlaceholder && !s.isSeminario && s.id !== 'PPS'
    );
    const idsParaAprobar = obligatorias
      .filter((m: any) => {
        const estadoActual = materias[m.id] || (m.level === 1 ? 'available' : 'disabled');
        return estadoActual !== 'disabled' && estadoActual !== 'aprobada';
      })
      .map((m: any) => m.id.toString());

    if (idsParaAprobar.length > 0) {
      marcarMultiplesAprobadas(idsParaAprobar);
    }
  };

  const ejecutarCambioEstado = (subjectId: string, accion: AccionMateria) => {
    const estadoActual = materias[subjectId] || 'available';
    const tieneEventos = detalles[subjectId]?.eventos?.length > 0;

    const isAprobando = accion === 'set_aprobada' || (accion === 'toggle_aprobada' && estadoActual !== 'aprobada');

    if (estadoActual === 'cursando' && isAprobando && tieneEventos) {
      setModalConfig({
        isOpen: true,
        title: 'Materia con eventos activos',
        message: 'Al marcar esta materia como Aprobada, se eliminarán todos los parciales y eventos que tenías agendados para su cursada. ¿Querés continuar?',
        confirmText: 'Sí, aprobar y limpiar',
        isDanger: false,
        onConfirm: () => {
          const infoLimpia = { ...detalles[subjectId], eventos: [], comision: null };
          actualizarDetalleMateria(subjectId, infoLimpia);
          cambiarEstadoMateria(subjectId, accion);
          closeModal();
        }
      });
    } else {
      cambiarEstadoMateria(subjectId, accion);
    }
  };

  const handleMateriaClick = (subject: Materia, estadoActual: string) => {
    if (estadoActual === 'disabled') {
      setBlockedShake(subject.id);
      setTimeout(() => setBlockedShake(prev => (prev === subject.id ? null : prev)), 400);
    }
    setSelectedSubject(subject);
  };

  const handleReiniciarClick = () => {
    setModalConfig({
      isOpen: true,
      title: '¿Reiniciar progreso?',
      message: 'Estás a punto de borrar TODO tu progreso (materias, notas, eventos y configuraciones) de la base de datos de forma permanente. Esta acción no se puede deshacer.',
      confirmText: 'Sí, borrar todo',
      isDanger: true,
      onConfirm: async () => {
        await reiniciarProgreso();
        window.location.reload();
      }
    });
  };

  return (
    <>
      <style>{`
        .career-selector { background: var(--panel); border: 1px solid var(--border); color: var(--text-strong); padding: 8px 12px; border-radius: 8px; font-size: 0.85rem; font-weight: bold; outline: none; cursor: pointer; transition: all 0.2s; max-width: 250px; text-overflow: ellipsis; white-space: nowrap; }
        .career-selector:hover { border-color: var(--cursando); }

        .plan-stats-bar-override {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 24px;
        }
        .stats-row-1 {
          display: flex;
          align-items: center;
          gap: 24px;
          flex-shrink: 0;
        }
        .stats-row-2 {
          display: flex;
          align-items: center;
          gap: 16px;
          flex: 1;
        }
        .stats-progress-wrapper {
          flex: 1;
          display: flex;
          align-items: center;
          width: 100%;
        }

        @media (max-width: 900px) {
          .career-selector { display: none; } /* En móviles ocultamos el select largo de la navbar del plan para que no estalle */

          .plan-stats-bar-override {
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 12px !important;
            padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)) !important;
            height: auto !important;
            overflow: visible !important;
          }
          .stats-row-1 {
            width: 100%;
            justify-content: space-between !important;
            gap: 5px !important;
          }
          .stats-row-2 {
            width: 100%;
            justify-content: space-between !important;
            gap: 12px !important;
          }
          .plan-stats-bar-override .stat:nth-child(4) {
            display: flex !important;
          }
          .stats-row-1 .stat-val { font-size: 0.95rem !important; }
          .stats-row-1 .stat-label { font-size: 0.6rem !important; letter-spacing: -0.5px; }
        }
      `}</style>

      <main id="main-content" className="pantalla plan-pantalla">

        <div style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '0 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>

            <div className="header-titles" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 className="logo">Plan de <span>estudios</span></h1>

            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

            {todasLasCarreras?.length > 1 && (
              <Select ariaLabel="Cambiar carrera actual" className="career-selector" value={careerId} onChange={setCarreraActiva} options={todasLasCarreras.map(id => ({ value: id, label: NOMBRES_CARRERAS[id] || id }))} />
            )}
              <button type="button" className="boton secundario" onClick={() => setIsSimuladorOpen(true)}>¿Qué destrabo?</button>
            </div>

          </div>
        </div>
        <div style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '0 16px' }}>
          <PlanAnios onMateria={handleMateriaClick} onMarcarNivel={marcarNivel} shakeId={blockedShake} storageKey={TAB_STORAGE_KEY} />
        </div>

        <div className="stats-bar plan-stats-bar-override" style={{ position: 'sticky', width: '100%', zIndex: 900, background: 'var(--bg)', borderTop: '1px solid var(--border)', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>

          <div className="stats-row-1">
            <div className="stat">
              <span className="stat-val" style={{ color: 'var(--aprobada)' }}>{stats.aprobadas}</span>
              <span className="stat-label">aprobadas</span>
            </div>
            <div className="stat">
              <span className="stat-val" style={{ color: 'var(--cursada)' }}>{stats.cursadas}</span>
              <span className="stat-label">cursadas</span>
            </div>
            <div className="stat">
              <span className="stat-val" style={{ color: 'var(--cursando)' }}>{stats.cursando}</span>
              <span className="stat-label">cursando</span>
            </div>
            <div className="stat">
              <span className="stat-val" style={{ color: 'var(--muted)' }}>
                {careerData?.careerInfo?.creditosTotales || SUBJECTS.length}
              </span>
              <span className="stat-label">total materias</span>
            </div>
          </div>

          <div className="stats-row-2">
            <span style={{ color: 'var(--text-strong)', fontSize: '0.85rem', fontWeight: 'bold', flexShrink: 0 }}>{stats.porcentaje}%</span>

            <div className="stats-progress-wrapper">
              <div className="progress-bar" style={{ width: '100%', height: '6px' }}>
                <div className="progress-fill" style={{ width: `${stats.porcentaje}%` }}></div>
              </div>
            </div>

            <button
              className="btn-secondary"
              style={{ display: 'flex', gap: '6px', alignItems: 'center', padding: '6px 12px', flexShrink: 0 }}
              onClick={handleReiniciarClick}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>
              </svg>
              Reiniciar
            </button>
          </div>

        </div>

        <ConfirmModal
          isOpen={modalConfig.isOpen}
          title={modalConfig.title}
          message={modalConfig.message}
          confirmText={modalConfig.confirmText}
          isDanger={modalConfig.isDanger}
          onConfirm={modalConfig.onConfirm}
          onCancel={closeModal}
        />

        {isSimuladorOpen && (
          <PanelLateral ariaLabel="¿Qué destrabo?" onCerrar={cerrarSimulador}>
            <div className="md">
              <div className="md-cabecera">
                <h2 className="md-titulo">¿Qué destrabo?</h2>
                <p className="pantalla-sub">Elegí cómo te iría y mirá qué materias se te habilitan.</p>
              </div>
              <SimuladorDestrabe estados={materias} career={careerData} />
            </div>
          </PanelLateral>
        )}

        <MateriaDetailModal
          isOpen={selectedSubject !== null}
          onClose={() => setSelectedSubject(null)}
          subject={selectedSubject}
          estadoActual={selectedSubject ? obtenerEstado(selectedSubject) : 'available'}
          materias={materias}
          detalles={detalles}
          careerData={careerData}
          onCambiarEstado={(accion) => selectedSubject && ejecutarCambioEstado(selectedSubject.id, accion)}
          onEditarNota={() => setIsGradeModalOpen(true)}
          segunda={selectedSubject?.comisiones?.length ? (
            <>
              <div className="md-segunda-titulo">Comisiones y horarios</div>
              <ComisionesMateria
                comisiones={[...selectedSubject.comisiones].sort((a, b) => Number(carreraDeComision(b.id) === carreraPropia(careerId)) - Number(carreraDeComision(a.id) === carreraPropia(careerId)))}
                elegida={detalles[selectedSubject.id]?.comision}
              />
            </>
          ) : undefined}
        />

        <GradeModal
          isOpen={isGradeModalOpen}
          onClose={() => setIsGradeModalOpen(false)}
          materiaName={selectedSubject?.name || ''}
          initialNota={selectedSubject ? detalles[selectedSubject.id]?.notaFinal : null}
          initialDificultad={selectedSubject ? detalles[selectedSubject.id]?.dificultad : null}
          initialAnio={selectedSubject ? detalles[selectedSubject.id]?.anioAprobada : null}
          onSubmit={(nota, dificultad, anio) => {
            if (selectedSubject) {
              actualizarDetalleMateria(selectedSubject.id, d => ({ ...d, notaFinal: nota, dificultad, anioAprobada: anio }));
            }
          }}
        />

      </main>
    </>
  );
}
