'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { supabase } from '../../../../../src/lib/supabase';
import ConfirmModal from '../../../../../src/components/ConfirmModal';
import { useAdmin } from '../../useAdmin';
import { CareerInfo, Comision } from '../../../../../src/domain/entities/Materia';
import { PlanDatos } from '../../../../../src/lib/catalogo/tipos';
import { validarPlan } from '../../../../../src/lib/catalogo/validarPlan';
import { FilaMateria, aplanar, materiasQuitadas, rearmar } from '../../../../../src/lib/catalogo/editor';

interface Meta { id: string; facultad_id: string; nombre: string; nombre_corto: string; anio_plan: number | null; publicado: boolean }

const INFO_VACIA: CareerInfo = { id: '', universidad: '', nombre: '', plan: '', tituloIntermedio: '', tituloFinal: '', creditosTotales: 0 };
const slug = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const numero = (v: string) => (v.trim() === '' ? undefined : Number(v));

export default function EditorPlan() {
  const { id: idRuta } = useParams<{ id: string }>();
  // creado: un plan nuevo ya guardado pasa a editarse con update.
  const [creado, setCreado] = useState(false);
  const nuevo = idRuta === 'nuevo' && !creado;
  const facultadNueva = useSearchParams().get('facultad') ?? '';
  const { rol, cargando } = useAdmin();

  const [meta, setMeta] = useState<Meta>({ id: '', facultad_id: facultadNueva, nombre: '', nombre_corto: '', anio_plan: null, publicado: false });
  const [info, setInfo] = useState<CareerInfo>(INFO_VACIA);
  const [filas, setFilas] = useState<FilaMateria[]>([]);
  const [original, setOriginal] = useState<PlanDatos | null>(null);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [json, setJson] = useState('');
  const [errores, setErrores] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmarQuitadas, setConfirmarQuitadas] = useState<string[] | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (cargando || idRuta === 'nuevo') return;
    supabase.from('planes').select('id, facultad_id, nombre, nombre_corto, anio_plan, publicado, datos').eq('id', idRuta).maybeSingle().then(({ data }) => {
      if (!data) { setAviso('No existe ese plan.'); return; }
      const { datos, ...m } = data as Meta & { datos: PlanDatos };
      setMeta(m); setInfo(datos.careerInfo); setFilas(aplanar(datos)); setOriginal(datos);
    });
  }, [cargando, idRuta]);

  const datos = useMemo(() => rearmar({ ...info, id: meta.id, nombre: info.nombre || meta.nombre }, filas), [info, meta.id, meta.nombre, filas]);

  if (cargando) return <main className="pantalla"><p className="vacio-sub">Cargando…</p></main>;
  const puede = rol === 'super' || rol === meta.facultad_id;
  if (!puede && meta.facultad_id) return <main className="pantalla"><p className="vacio-sub">Este plan es de otra facultad. <Link href="/admin" className="ui-link">Volver al panel</Link></p></main>;

  const cambiarFila = (i: number, cambio: Partial<FilaMateria>) => setFilas(fs => fs.map((f, k) => (k === i ? { ...f, ...cambio } : f)));
  const cambiarComision = (i: number, c: number, cambio: Partial<Comision>) =>
    cambiarFila(i, { comisiones: (filas[i].comisiones ?? []).map((x, k) => (k === c ? { ...x, ...cambio } : x)) });

  const importar = () => {
    try {
      const d = JSON.parse(json) as PlanDatos;
      const errs = validarPlan(d);
      if (!d?.careerInfo || !Array.isArray(d.SUBJECTS)) throw new Error('Falta careerInfo o SUBJECTS.');
      setInfo(d.careerInfo); setFilas(aplanar(d)); setErrores(errs);
      setMeta(m => ({ ...m, nombre: m.nombre || d.careerInfo.nombre }));
      setAviso(errs.length ? 'Importado con errores: revisalos antes de guardar.' : 'Importado. Revisalo y guardá.');
    } catch (e) {
      setAviso(`No se pudo importar: ${e instanceof Error ? e.message : 'JSON inválido'}`);
    }
  };

  const guardar = async (forzar = false) => {
    const errs = validarPlan(datos);
    if (!meta.id) errs.unshift('Falta el id del plan.');
    if (!meta.nombre.trim() || !meta.nombre_corto.trim()) errs.unshift('Faltan el nombre o el nombre corto.');
    setErrores(errs);
    if (errs.length) return;
    const quitadas = original ? materiasQuitadas(original, datos) : [];
    if (quitadas.length && !forzar) { setConfirmarQuitadas(quitadas); return; }
    setGuardando(true);
    const fila = { ...meta, datos };
    const { error } = nuevo ? await supabase.from('planes').insert(fila) : await supabase.from('planes').update(fila).eq('id', meta.id);
    setGuardando(false);
    if (error) { setAviso(`No se guardó: ${error.message}`); return; }
    setOriginal(datos);
    setAviso(meta.publicado ? 'Guardado y publicado. El buscador lo muestra en un minuto.' : 'Guardado como borrador.');
    // history.replaceState (integrado con el router de Next) cambia la URL sin
    // remontar la página, así el aviso de guardado sigue a la vista.
    if (nuevo) { setCreado(true); window.history.replaceState(null, '', `/admin/planes/${meta.id}`); }
  };

  const niveles = [...new Set(filas.map(f => f.electivaNivel ?? f.level ?? 0))].sort((a, b) => a - b);

  return (
    <main className="pantalla admin">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">{nuevo ? 'Nuevo ' : ''}<span>{meta.nombre || 'plan'}</span></h1>
          <p className="pantalla-sub"><Link href="/admin" className="ui-link">Volver al panel</Link> · {meta.facultad_id}</p>
        </div>
        <div className="admin-acciones">
          <label className="admin-check"><input type="checkbox" checked={meta.publicado} onChange={e => setMeta({ ...meta, publicado: e.target.checked })} /> Publicado</label>
          <button type="button" className="boton" disabled={guardando} onClick={() => guardar()}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </header>

      {aviso && <p role="status" className="nota-resultado">{aviso}</p>}
      {errores.length > 0 && <ul role="alert" className="ui-error admin-errores">{errores.map(e => <li key={e}>{e}</li>)}</ul>}

      <section className="panel admin-bloque">
        <h2>Datos del plan</h2>
        <div className="admin-grilla">
          <label className="campo"><span className="etiqueta">Id (no cambia después de guardar)</span>
            <input className="ui-field" value={meta.id} disabled={!nuevo} onChange={e => setMeta({ ...meta, id: slug(e.target.value) })} placeholder={`${meta.facultad_id}-carrera-2026`} />
          </label>
          <label className="campo"><span className="etiqueta">Nombre</span>
            <input className="ui-field" value={meta.nombre} onChange={e => { const nombre = e.target.value; setMeta(m => ({ ...m, nombre, id: nuevo && (!m.id || m.id.startsWith(`${m.facultad_id}-`)) ? slug(`${m.facultad_id}-${nombre}-${m.anio_plan ?? ''}`) : m.id })); setInfo(i => ({ ...i, nombre })); }} />
          </label>
          <label className="campo"><span className="etiqueta">Nombre corto</span>
            <input className="ui-field" value={meta.nombre_corto} onChange={e => setMeta({ ...meta, nombre_corto: e.target.value })} />
          </label>
          <label className="campo"><span className="etiqueta">Año del plan</span>
            <input className="ui-field" inputMode="numeric" value={meta.anio_plan ?? ''} onChange={e => setMeta({ ...meta, anio_plan: numero(e.target.value) ?? null })} />
          </label>
          <label className="campo"><span className="etiqueta">Resolución u ordenanza</span>
            <input className="ui-field" value={info.plan} onChange={e => setInfo({ ...info, plan: e.target.value })} />
          </label>
          <label className="campo"><span className="etiqueta">Universidad, como se muestra</span>
            <input className="ui-field" value={info.universidad} onChange={e => setInfo({ ...info, universidad: e.target.value })} />
          </label>
          <label className="campo"><span className="etiqueta">Título intermedio</span>
            <input className="ui-field" value={info.tituloIntermedio} onChange={e => setInfo({ ...info, tituloIntermedio: e.target.value })} />
          </label>
          <label className="campo"><span className="etiqueta">Título intermedio hasta el nivel</span>
            <input className="ui-field" inputMode="numeric" value={info.intermedioHastaNivel ?? ''} onChange={e => setInfo({ ...info, intermedioHastaNivel: numero(e.target.value) })} />
          </label>
          <label className="campo"><span className="etiqueta">Título final</span>
            <input className="ui-field" value={info.tituloFinal} onChange={e => setInfo({ ...info, tituloFinal: e.target.value })} />
          </label>
          <label className="campo"><span className="etiqueta">Créditos totales</span>
            <input className="ui-field" inputMode="numeric" value={info.creditosTotales} onChange={e => setInfo({ ...info, creditosTotales: numero(e.target.value) ?? 0 })} />
          </label>
          <label className="campo"><span className="etiqueta">Prefijo de los códigos (SIS-)</span>
            <input className="ui-field" value={info.prefijoMaterias ?? ''} onChange={e => setInfo({ ...info, prefijoMaterias: e.target.value || undefined })} />
          </label>
          <label className="admin-check"><input type="checkbox" checked={!!info.sinCorrelativasPorHoras} onChange={e => setInfo({ ...info, sinCorrelativasPorHoras: e.target.checked || undefined })} /> Plan de 30 horas (UTN-FRLP)</label>
        </div>
      </section>

      <section className="panel admin-bloque">
        <div className="admin-bloque-cabeza">
          <h2>Materias <span className="md-tenue">({filas.length})</span></h2>
          <button type="button" className="boton secundario" onClick={() => setFilas([...filas, { id: info.prefijoMaterias ?? '', name: '', level: 1, correlCursada: [], correlAprobada: [] }])}>Agregar materia</button>
        </div>
        <div className="admin-tabla-scroll">
          <table className="admin-tabla">
            <thead><tr><th>Código</th><th>Nº</th><th>Nombre</th><th>Nivel</th><th>Horas</th><th>Duración</th><th>Electiva (nivel)</th><th>Hs anuales</th><th /></tr></thead>
            <tbody>
              {filas.map((f, i) => (
                <FilaEditor key={i} f={f} i={i} abierta={abierta === i} materias={filas} cambiar={cambiarFila} cambiarComision={cambiarComision}
                  alternar={() => setAbierta(abierta === i ? null : i)} quitar={() => { setFilas(filas.filter((_, k) => k !== i)); setAbierta(null); }} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel admin-bloque">
        <h2>Vista previa</h2>
        <div className="admin-previa">
          {niveles.map(n => (
            <div key={n}>
              <h3 className="etiqueta">{n ? `Nivel ${n}` : 'Sin nivel'}</h3>
              <ul>{filas.filter(f => (f.electivaNivel ?? f.level ?? 0) === n).map((f, k) => <li key={k}>{f.name || <em>sin nombre</em>}{f.electivaNivel !== undefined && <span className="md-tenue"> · electiva</span>}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="panel admin-bloque">
        <h2>Importar JSON</h2>
        <p className="pantalla-sub">Pegá un plan con careerInfo, SUBJECTS y ELECTIVAS. Reemplaza lo que estás editando; no se guarda hasta que toques Guardar.</p>
        <textarea className="ui-field admin-json" value={json} onChange={e => setJson(e.target.value)} aria-label="JSON del plan" spellCheck={false} />
        <div className="md-acciones">
          <button type="button" className="boton secundario" onClick={() => setJson(JSON.stringify(datos, null, 1))}>Copiar el actual acá</button>
          <button type="button" className="boton" disabled={!json.trim()} onClick={importar}>Importar</button>
        </div>
      </section>

      <ConfirmModal
        isOpen={!!confirmarQuitadas}
        title="Vas a sacar materias"
        message={`Sacaste ${confirmarQuitadas?.length} ${confirmarQuitadas?.length === 1 ? 'materia' : 'materias'}. Quien las tenga marcadas las va a dejar de ver: ${confirmarQuitadas?.join(', ')}.`}
        confirmText="Guardar igual"
        isDanger
        onConfirm={() => { setConfirmarQuitadas(null); guardar(true); }}
        onCancel={() => setConfirmarQuitadas(null)}
      />
    </main>
  );
}

interface PropsFila {
  f: FilaMateria; i: number; abierta: boolean; materias: FilaMateria[];
  cambiar: (i: number, c: Partial<FilaMateria>) => void;
  cambiarComision: (i: number, c: number, cambio: Partial<Comision>) => void;
  alternar: () => void; quitar: () => void;
}

function FilaEditor({ f, i, abierta, materias, cambiar, cambiarComision, alternar, quitar }: PropsFila) {
  const otros = materias.filter(m => m.id && m.id !== f.id);
  const alternarCorrelativa = (campo: 'correlCursada' | 'correlAprobada', id: string) => {
    const actual = f[campo] ?? [];
    cambiar(i, { [campo]: actual.includes(id) ? actual.filter(x => x !== id) : [...actual, id] });
  };
  const lista = (campo: 'correlCursada' | 'correlAprobada') => (
    <div className="admin-checks" role="group">
      {otros.map(m => (
        <label key={m.id} className="admin-check"><input type="checkbox" checked={(f[campo] ?? []).includes(m.id)} onChange={() => alternarCorrelativa(campo, m.id)} /> {m.id} · {m.name}</label>
      ))}
    </div>
  );
  const comisiones = f.comisiones ?? [];
  return (
    <>
      <tr>
        <td><input className="ui-field" aria-label="Código" value={f.id} onChange={e => cambiar(i, { id: e.target.value.trim() })} /></td>
        <td><input className="ui-field corto" aria-label="Número" value={f.num ?? ''} onChange={e => cambiar(i, { num: e.target.value || undefined })} /></td>
        <td><input className="ui-field" aria-label="Nombre" value={f.name} onChange={e => cambiar(i, { name: e.target.value })} /></td>
        <td><input className="ui-field corto" aria-label="Nivel" inputMode="numeric" value={f.level ?? ''} onChange={e => cambiar(i, { level: numero(e.target.value) })} /></td>
        <td><input className="ui-field" aria-label="Horas" value={f.hours ?? ''} onChange={e => cambiar(i, { hours: e.target.value || undefined })} /></td>
        <td><input className="ui-field corto" aria-label="Duración" placeholder="1, 2, A" value={f.duration ?? ''} onChange={e => cambiar(i, { duration: e.target.value || undefined })} /></td>
        <td><input className="ui-field corto" aria-label="Electiva de nivel" inputMode="numeric" value={f.electivaNivel ?? ''} onChange={e => cambiar(i, { electivaNivel: numero(e.target.value) })} /></td>
        <td><input className="ui-field corto" aria-label="Horas anuales de electiva" inputMode="numeric" value={f.annualHours ?? ''} onChange={e => cambiar(i, { annualHours: numero(e.target.value) })} /></td>
        <td className="admin-fila-acciones">
          <button type="button" className="ui-link" onClick={alternar} aria-expanded={abierta}>{abierta ? 'Cerrar' : 'Correlativas y comisiones'}</button>
          <button type="button" className="ui-link peligro" onClick={quitar}>Quitar</button>
        </td>
      </tr>
      {abierta && (
        <tr className="admin-detalle">
          <td colSpan={9}>
            <div className="admin-grilla">
              <div className="campo"><span className="etiqueta">Para cursarla, cursadas</span>{lista('correlCursada')}</div>
              <div className="campo"><span className="etiqueta">Para cursarla, aprobadas</span>{lista('correlAprobada')}</div>
              <label className="admin-check"><input type="checkbox" checked={!!f.isElectivePlaceholder} onChange={e => cambiar(i, { isElectivePlaceholder: e.target.checked || undefined })} /> Es el casillero de horas electivas del nivel</label>
              {f.isElectivePlaceholder && (
                <label className="campo"><span className="etiqueta">Horas electivas que pide</span>
                  <input className="ui-field corto" inputMode="numeric" value={f.targetHours ?? ''} onChange={e => cambiar(i, { targetHours: numero(e.target.value) })} />
                </label>
              )}
            </div>
            <h3 className="etiqueta">Comisiones</h3>
            {comisiones.map((c, k) => (
              <div key={k} className="admin-comision">
                <input className="ui-field corto" aria-label="Código de comisión" value={c.id} onChange={e => cambiarComision(i, k, { id: e.target.value })} />
                <input className="ui-field corto" aria-label="Duración de la comisión" placeholder="1, 2, A" value={c.duration ?? ''} onChange={e => cambiarComision(i, k, { duration: e.target.value || undefined })} />
                {c.dias.map((d, j) => (
                  <span key={j} className="admin-dia">
                    <input className="ui-field" aria-label="Día" value={d.nombre} onChange={e => cambiarComision(i, k, { dias: c.dias.map((x, y) => (y === j ? { ...x, nombre: e.target.value } : x)) })} />
                    <input className="ui-field corto" aria-label="Inicio" placeholder="18:00" inputMode="numeric" value={d.inicio} onChange={e => cambiarComision(i, k, { dias: c.dias.map((x, y) => (y === j ? { ...x, inicio: e.target.value } : x)) })} />
                    <input className="ui-field corto" aria-label="Fin" placeholder="20:00" inputMode="numeric" value={d.fin} onChange={e => cambiarComision(i, k, { dias: c.dias.map((x, y) => (y === j ? { ...x, fin: e.target.value } : x)) })} />
                    <button type="button" className="ui-link peligro" onClick={() => cambiarComision(i, k, { dias: c.dias.filter((_, y) => y !== j) })}>Quitar día</button>
                  </span>
                ))}
                <button type="button" className="ui-link" onClick={() => cambiarComision(i, k, { dias: [...c.dias, { nombre: 'Lunes', inicio: '18:00', fin: '20:00' }] })}>Agregar día</button>
                <button type="button" className="ui-link peligro" onClick={() => cambiar(i, { comisiones: comisiones.filter((_, y) => y !== k) })}>Quitar comisión</button>
              </div>
            ))}
            <button type="button" className="boton secundario" onClick={() => cambiar(i, { comisiones: [...comisiones, { id: '', dias: [] }] })}>Agregar comisión</button>
          </td>
        </tr>
      )}
    </>
  );
}
