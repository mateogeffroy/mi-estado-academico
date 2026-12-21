/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { ReactNode, useState } from 'react';
import { usePlan } from '../../context/PlanContext';
import { Materia } from '../../domain/entities/Materia';
import { EstadoMateria } from '../../domain/entities/Progreso';
import AvisoPlanHoras from './AvisoPlanHoras';
import { horasAnuales } from '../../domain/services/electivas';

type ActiveLevel = number | 'todos';

const leerTabGuardada = (key: string): ActiveLevel | null => {
  if (typeof window === 'undefined') return null;
  const saved = window.localStorage.getItem(key);
  if (saved === 'todos') return 'todos';
  const n = Number(saved);
  return Number.isFinite(n) && n > 0 ? n : null;
};

// El plan por años (pestañas, tarjetas y electivas), tal como se ve en /plan.
// Lo usan el Plan y Cuatrimestre; este último lo filtra con `visible` y le
// agrega a cada tarjeta lo suyo con `extra` y `clase`.
export default function PlanAnios({ onMateria, visible, extra, clase, onMarcarNivel, shakeId, storageKey }: {
  onMateria: (subject: Materia, estado: EstadoMateria) => void;
  visible?: (subject: Materia, estado: EstadoMateria) => boolean;
  extra?: (subject: Materia) => ReactNode;
  clase?: (subject: Materia) => string;
  onMarcarNivel?: (lvl: number) => void;
  shakeId?: string | null;
  storageKey: string;
}) {
  const { materias, detalles, stats, careerData } = usePlan();
  const { SUBJECTS, ELECTIVAS } = careerData;
  const maxLevel = Math.max(...SUBJECTS.map((s: any) => s.level || 1));
  const levels = Array.from({ length: maxLevel }, (_, i) => i + 1);
  const [activeLevelOverride, setActiveLevelOverride] = useState<ActiveLevel | null>(() => leerTabGuardada(storageKey));
  const [electivasAbiertas, setElectivasAbiertas] = useState<Record<number, boolean>>({});
  const toggleElectivas = (lvl: number) => setElectivasAbiertas((prev) => ({ ...prev, [lvl]: !prev[lvl] }));

  const obtenerEstadoBase = (subject: any): EstadoMateria => {
    // Una cursada que se recursa se ve como cursando (ver estadosVisibles).
    let estado = materias[subject.id] === 'cursada' && detalles[subject.id]?.recursando ? 'cursando' : materias[subject.id];
    if (!estado) estado = (subject.level === 1 || subject.isElective || subject.isElectivePlaceholder) ? 'available' : 'disabled';
    return estado;
  };
  const obtenerEstado = obtenerEstadoBase;
  const esVisible = (s: any) => !visible || visible(s, obtenerEstado(s));
  // Con filtro, solo los años que tienen algo para mostrar.
  const niveles = visible
    ? levels.filter((lvl) => SUBJECTS.some((s: any) => s.level === lvl && esVisible(s)) || (ELECTIVAS?.[lvl as keyof typeof ELECTIVAS] || []).some(esVisible))
    : levels;

  // isSeminario: materias como "Seminario Integrador" son extra, no forman
  // parte del bloque del año (no cuentan para su progreso ni para si está
  // completo/bloqueado). Se siguen mostrando y se pueden marcar igual.
  const cardsDeNivel = (lvl: number) => SUBJECTS.filter((s: any) => s.level === lvl && !s.isSeminario);

  type EstadoNivel = 'complete' | 'active' | 'locked';
  const nivelStatus = (lvl: number): EstadoNivel => {
    const cards = cardsDeNivel(lvl);
    if (cards.length === 0) return 'active';
    const estados = cards.map(obtenerEstado);
    if (estados.every((e) => e === 'aprobada')) return 'complete';
    if (estados.every((e) => e === 'disabled')) return 'locked';
    return 'active';
  };

  // Color de la tab: gris "sin comenzar" (0 aprobadas y nada cursando),
  // azul "en progreso" (algo aprobado, o 0 aprobadas pero hay algo
  // cursando), verde "completado" (todo aprobado). Independiente de si el
  // año está bloqueado por correlativas: un año recién habilitado también
  // arranca gris.
  type TabEstado = 'vacio' | 'progreso' | 'completo';
  const tabEstado = (lvl: number): TabEstado => {
    const cards = cardsDeNivel(lvl);
    if (cards.length === 0) return 'vacio';
    const estados = cards.map(obtenerEstado);
    const aprobadas = estados.filter((e) => e === 'aprobada').length;
    if (aprobadas === cards.length) return 'completo';
    if (aprobadas > 0 || estados.some((e) => e === 'cursando')) return 'progreso';
    return 'vacio';
  };

  // Año a mostrar: el que el usuario tocó a mano (o retomado de
  // localStorage), o si no hay nada guardado/válido, el primer año
  // "activo" (con algo cursable/en curso). Si la tab guardada era de otra
  // carrera con menos años, se ignora y cae al default.
  const defaultLevel = niveles.find((lvl) => nivelStatus(lvl) === 'active') ?? niveles[0] ?? 1;
  const activeLevel: ActiveLevel =
    activeLevelOverride === 'todos'
      ? 'todos'
      : activeLevelOverride !== null && niveles.includes(activeLevelOverride)
        ? activeLevelOverride
        : defaultLevel;

  const selectLevel = (lvl: ActiveLevel) => {
    setActiveLevelOverride(lvl);
    if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, String(lvl));
  };

  // Resumen del año activo (título, estado, marcar todas) para mostrarlo en
  // la misma fila que las tabs, a la derecha. No aplica en "Todos", donde
  // cada bloque ya trae el suyo propio.
  // En "Todos" la fila de pestañas lleva el título del primer año; el resto trae el suyo.
  const summaryLevel = activeLevel === 'todos' ? (niveles[0] ?? null) : activeLevel;
  const summaryCards = summaryLevel !== null ? cardsDeNivel(summaryLevel) : [];
  const summaryStatus = summaryLevel !== null ? nivelStatus(summaryLevel) : 'active';
  const summaryAprobadas = summaryCards.filter((s: any) => obtenerEstado(s) === 'aprobada').length;
  const summaryObligatorias = summaryLevel !== null
    ? SUBJECTS.filter((s: any) => s.level === summaryLevel && !s.isElective && !s.isElectivePlaceholder)
    : [];
  const summaryHayPendientes = summaryObligatorias.some((m: any) => {
    const e = materias[m.id] || (m.level === 1 ? 'available' : 'disabled');
    return e !== 'disabled' && e !== 'aprobada';
  });


  const renderCard = (subject: any) => {
    const estadoActual = obtenerEstado(subject);

    // Enfoque anual de la ordenanza: "N hs anuales" (las electivas traen además la cursada real).
    let displayHours = horasAnuales(subject.hours) !== null ? `${horasAnuales(subject.hours)} hs anuales` : subject.hours;

    const isUnlp = careerData.careerInfo.id.includes('unlp');
    if (isUnlp && ['1S', '2S', 'Ingreso'].includes(displayHours)) {
      displayHours = '';
    }

    if (subject.isElectivePlaceholder) {
      const electivasNivel = ELECTIVAS?.[subject.level as keyof typeof ELECTIVAS] || [];
      let aprobadaHours = 0; let cursadaHours = 0;
      electivasNivel.forEach((el: any) => {
        if (materias[el.id] === 'aprobada') aprobadaHours += el.annualHours || 0;
        else if (['cursada', 'cursando'].includes(materias[el.id])) cursadaHours += el.annualHours || 0;
      });

      const target = subject.targetHours || 0;
      const totalActive = aprobadaHours + cursadaHours;

      if (aprobadaHours >= target) {
        displayHours = `Aprobado: ${aprobadaHours}/${target} hs`;
      } else if (totalActive > 0) {
        displayHours = `Cursando: ${totalActive}/${target} hs`;
      } else {
        displayHours = `Progreso: ${totalActive}/${target} hs`;
      }
    }

    const isShaking = shakeId === subject.id;
    const isPlaceholderOpen = subject.isElectivePlaceholder && !!electivasAbiertas[subject.level];

    const getStatusIcon = (status: string) => {
      switch (status) {
        case 'aprobada':
          return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>;
        case 'cursada':
          return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>;
        case 'cursando':
          return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>;
        case 'disabled':
          return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
        default:
          return null;
      }
    };

    let durationBadges = null;

    if (!subject.isElectivePlaceholder) {
      const isCardColored = estadoActual === 'aprobada' || estadoActual === 'cursada' || estadoActual === 'cursando';

      const duracionesSet = new Set<string>();
      if (estadoActual !== 'disabled') {
        if (subject.duration === 'C') {
          duracionesSet.add('1');
          duracionesSet.add('2');
        } else if (subject.duration) {
          duracionesSet.add(subject.duration);
        }

        (subject.comisiones || []).forEach((c: any) => {
          if (c.duration === 'C') {
            duracionesSet.add('1');
            duracionesSet.add('2');
          } else if (c.duration) {
            duracionesSet.add(c.duration);
          }
        });
      }

      const duracionesUnicas = Array.from(duracionesSet);

      if (duracionesUnicas.length === 0 && !subject.isOutdated && estadoActual !== 'disabled') {
        duracionesUnicas.push('A');
      }

      const hasTrackBadges = subject.isApu || subject.isProfesorado;

      if (duracionesUnicas.length > 0 || hasTrackBadges) {
        durationBadges = (
          <div style={{ marginTop: '6px', marginBottom: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {duracionesUnicas.sort().map(dur => {
              let label = 'Anual';
              let pillBg = 'var(--cuatri-a)';
              const pillColor = '#ffffff';

              const usaCuatrimestres = careerData.careerInfo.id.includes('psicologia') || careerData.careerInfo.id.includes('sonido');

              if (dur === '1') {
                label = (isUnlp && !usaCuatrimestres) ? '1S' : '1C';
                pillBg = 'var(--cuatri-1)';
              } else if (dur === '2') {
                label = (isUnlp && !usaCuatrimestres) ? '2S' : '2C';
                pillBg = 'var(--cuatri-2)';
              } else if (dur === 'Ingreso') {
                label = 'Ingreso';
                pillBg = 'rgba(168, 85, 247, 0.85)';
              }

              const finalBg = isCardColored ? 'rgba(0, 0, 0, 0.6)' : pillBg;
              const finalColor = isCardColored ? 'rgba(255, 255, 255, 0.95)' : pillColor;

              return (
                <span key={dur} style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  background: finalBg, color: finalColor, padding: '4px 12px',
                  borderRadius: '20px', fontSize: '0.75rem', fontWeight: '800',
                  letterSpacing: '0.3px', pointerEvents: 'none',
                  border: isCardColored ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  fontVariantNumeric: 'tabular-nums lining-nums',
                }}>
                  {label}
                </span>
              );
            })}

            {subject.isApu && (
              <span key="apu" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: isCardColored ? 'rgba(0, 0, 0, 0.6)' : 'rgba(6, 182, 212, 0.85)',
                color: isCardColored ? 'rgba(255, 255, 255, 0.95)' : '#ffffff',
                padding: '4px 12px',
                borderRadius: '20px', fontSize: '0.75rem', fontWeight: '800',
                letterSpacing: '0.3px', pointerEvents: 'none',
                border: isCardColored ? '1px solid rgba(255,255,255,0.1)' : 'none',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}>
                APU
              </span>
            )}

            {subject.isProfesorado && (
              <span key="prof" style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: isCardColored ? 'rgba(0, 0, 0, 0.6)' : 'rgba(245, 158, 11, 0.85)',
                color: isCardColored ? 'rgba(255, 255, 255, 0.95)' : '#ffffff',
                padding: '4px 12px',
                borderRadius: '20px', fontSize: '0.75rem', fontWeight: '800',
                letterSpacing: '0.3px', pointerEvents: 'none',
                border: isCardColored ? '1px solid rgba(255,255,255,0.1)' : 'none',
                fontFamily: 'system-ui, -apple-system, sans-serif',
              }}>
                Profesorado
              </span>
            )}
          </div>
        );
      }
    }

    return (
      <div
        key={subject.id}
        className={`subject-card ${estadoActual} ${isShaking ? 'highlight-blocked' : ''} ${subject.isElectivePlaceholder ? 'electiva-toggle-card' : ''} ${isPlaceholderOpen ? 'open' : ''} ${clase?.(subject) ?? ''}`}
        onClick={() => subject.isElectivePlaceholder ? toggleElectivas(subject.level) : onMateria(subject, estadoActual)}
        role={subject.isElectivePlaceholder ? 'button' : undefined}
        tabIndex={subject.isElectivePlaceholder ? 0 : undefined}
        aria-expanded={subject.isElectivePlaceholder ? isPlaceholderOpen : undefined}
        onKeyDown={subject.isElectivePlaceholder ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleElectivas(subject.level); } } : undefined}
        style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
      >
        <div className="subject-num">{subject.num}</div>
        <div className="subject-name">{subject.name}</div>
        {durationBadges}
        {displayHours && <div className="subject-hours" style={{ marginTop: durationBadges ? '0' : '10px' }}>{displayHours}</div>}
        {extra?.(subject)}
        <div className="subject-status-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {subject.isElectivePlaceholder
            ? <svg className="electiva-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
            : getStatusIcon(estadoActual)}
        </div>
      </div>
    );
  };

  // Un año completo: header (título, estado, marcar todas), grid de
  // materias y el panel de electivas. Se usa tanto para la vista de un
  // solo año como, repetida por cada año, para la tab "Todos". En la vista
  // de un solo año el header se muestra arriba, en la fila de tabs
  // (headerInline=false); en "Todos" cada bloque necesita el suyo propio.
  const renderYearBlock = (lvl: number, headerInline: boolean = true) => {
    const cards = cardsDeNivel(lvl);
    const status = nivelStatus(lvl);
    const aprobadasCount = cards.filter((s: any) => obtenerEstado(s) === 'aprobada').length;
    const obligatorias = SUBJECTS.filter((s: any) => s.level === lvl && !s.isElective && !s.isElectivePlaceholder).filter(esVisible);
    const electivas = (ELECTIVAS?.[lvl as keyof typeof ELECTIVAS] || []).filter(esVisible);
    // Con filtro, la tarjeta de electivas solo aparece si queda alguna para mostrar.
    const placeholders = SUBJECTS.filter((s: any) => s.level === lvl && s.isElectivePlaceholder && (!visible || electivas.length > 0));
    const hayPendientes = obligatorias.some((m: any) => {
      const e = materias[m.id] || (m.level === 1 ? 'available' : 'disabled');
      return e !== 'disabled' && e !== 'aprobada';
    });

    return (
      <div key={lvl} className="year-panel">
        {headerInline && (
          <div className="year-panel-header">
            <h2 className="year-panel-title" style={{ color: `var(--n${lvl})` }}>Año {lvl}</h2>

            {status === 'complete' ? (
              <span className="year-chip complete">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                Completo · {aprobadasCount}/{cards.length}
              </span>
            ) : status === 'locked' ? (
              <span className="year-chip locked">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                Bloqueado
              </span>
            ) : (
              <span className="year-chip active">{aprobadasCount}/{cards.length}</span>
            )}

            {onMarcarNivel && status !== 'locked' && hayPendientes && (
              <button className="mark-all-btn" onClick={() => onMarcarNivel(lvl)}>
                Marcar todas
              </button>
            )}
          </div>
        )}

        {status === 'locked' && !visible && (
          <div className="year-lock-note">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
            Se habilita cuando tengas al día las correlativas del nivel anterior.
          </div>
        )}

        <div className="subject-grid">
          {obligatorias.map(renderCard)}
          {placeholders.map(renderCard)}
        </div>

        {placeholders.length > 0 && (
          <div className={`electivas-panel ${electivasAbiertas[lvl] ? 'open' : ''}`}>
            <div className="electivas-panel-inner">
              <div className="electivas-req-note">
                Requiere <b>{placeholders[0].targetHours} hs anuales</b> de electivas de este nivel.
              </div>
              {electivas.length > 0 ? (
                <div className="subject-grid">{electivas.map(renderCard)}</div>
              ) : (
                <div className="electivas-empty">No hay electivas cargadas todavía para este nivel.</div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };


  return (
    <>
      <AvisoPlanHoras career={careerData} estados={materias} />

        <div className="plan-anios-tabs">
          <div className="year-tabs-row">
            {summaryLevel !== null && (
              <div className="year-tabs-summary">
                <h2 className="year-panel-title" style={{ color: `var(--n${summaryLevel})` }}>Año {summaryLevel}</h2>

                {summaryStatus === 'complete' ? (
                  <span className="year-chip complete">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    Completo · {summaryAprobadas}/{summaryCards.length}
                  </span>
                ) : summaryStatus === 'locked' ? (
                  <span className="year-chip locked">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                    Bloqueado
                  </span>
                ) : (
                  <span className="year-chip active">{summaryAprobadas}/{summaryCards.length}</span>
                )}

                {onMarcarNivel && summaryStatus !== 'locked' && summaryHayPendientes && (
                  <button className="mark-all-btn" onClick={() => onMarcarNivel(summaryLevel)}>
                    Marcar todas
                  </button>
                )}
              </div>
            )}

            <div className="year-tabs">
              <button
                type="button"
                className={`year-tab todos-tab ${activeLevel === 'todos' ? 'active' : ''}`}
                onClick={() => selectLevel('todos')}
              >
                <span className="tab-label">Todos</span>
                <span className="tab-frac">{stats.aprobadas}/{stats.totalMaterias}</span>
              </button>

              {niveles.map((lvl) => {
                const cards = cardsDeNivel(lvl);
                const aprobadasCount = cards.filter((s: any) => obtenerEstado(s) === 'aprobada').length;
                const estado = tabEstado(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    className={`year-tab ${estado} ${lvl === activeLevel ? 'active' : ''}`}
                    onClick={() => selectLevel(lvl)}
                  >
                    <span className="tab-label">Año {lvl}</span>
                    <span className="tab-frac">{aprobadasCount}/{cards.length}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="plan-anios-cuerpo">
          {activeLevel === 'todos' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
              {niveles.map((lvl, i) => renderYearBlock(lvl, i > 0))}
            </div>
          ) : (
            renderYearBlock(activeLevel, false)
          )}
        </div>
    </>
  );
}
