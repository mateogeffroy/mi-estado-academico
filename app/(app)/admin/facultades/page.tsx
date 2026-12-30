'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../../src/lib/supabase';
import Select from '../../../../src/components/ui/Select';
import { useAdmin } from '../useAdmin';
import { Facultad, Universidad } from '../../../../src/lib/catalogo/tipos';

const FAC_VACIA: Facultad = { id: '', universidad_id: '', nombre: '', ciudad: '', apodos: [] };
const slug = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Solo superadmin: universidades y facultades con sus apodos (para el buscador).
export default function FacultadesPage() {
  const { rol, cargando } = useAdmin();
  const [unis, setUnis] = useState<Universidad[]>([]);
  const [facs, setFacs] = useState<Facultad[]>([]);
  const [uni, setUni] = useState<Universidad>({ id: '', nombre: '', sigla: '' });
  const [fac, setFac] = useState<Facultad>(FAC_VACIA);
  const [apodos, setApodos] = useState('');
  const [editando, setEditando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const cargar = () => Promise.all([
    supabase.from('universidades').select('id, nombre, sigla').order('nombre'),
    supabase.from('facultades').select('id, universidad_id, nombre, ciudad, apodos').order('nombre'),
  ]).then(([u, f]) => { setUnis(u.data ?? []); setFacs(f.data ?? []); });
  useEffect(() => { if (!cargando) cargar(); }, [cargando]);

  if (cargando) return <main className="pantalla"><p className="vacio-sub">Cargando…</p></main>;
  if (rol !== 'super') return <main className="pantalla"><p className="vacio-sub">Solo el superadmin edita universidades y facultades. <Link href="/admin" className="ui-link">Volver al panel</Link></p></main>;

  const resultado = (error: { message: string } | null, texto: string) => {
    setAviso(error ? { ok: false, texto: error.message } : { ok: true, texto });
    if (!error) cargar();
    return !error;
  };

  const guardarUni = async (e: React.FormEvent) => {
    e.preventDefault();
    const fila = { ...uni, id: uni.id || slug(uni.sigla) };
    const { error } = await supabase.from('universidades').upsert(fila);
    if (resultado(error, `Universidad ${fila.sigla} guardada.`)) setUni({ id: '', nombre: '', sigla: '' });
  };

  const guardarFac = async (e: React.FormEvent) => {
    e.preventDefault();
    const fila = { ...fac, id: editando ?? (fac.id || `${fac.universidad_id}-${slug(fac.nombre.replace(/^facultad (regional |de )?/i, ''))}`), apodos: apodos.split(',').map(a => a.trim()).filter(Boolean) };
    const { error } = await supabase.from('facultades').upsert(fila);
    if (resultado(error, `${fila.nombre} guardada.`)) { setFac(FAC_VACIA); setApodos(''); setEditando(null); }
  };

  const editar = (f: Facultad) => { setEditando(f.id); setFac(f); setApodos(f.apodos.join(', ')); };

  return (
    <main className="pantalla admin">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Universidades y <span>facultades</span></h1>
          <p className="pantalla-sub"><Link href="/admin" className="ui-link">Volver al panel</Link></p>
        </div>
      </header>

      <section className="panel admin-bloque">
        <h2>Universidades</h2>
        <ul className="admin-lista">{unis.map(u => <li key={u.id}><strong>{u.sigla}</strong><span>{u.nombre}</span><span className="md-tenue">{u.id}</span></li>)}</ul>
        <form className="admin-form" onSubmit={guardarUni}>
          <input className="ui-field" required placeholder="Sigla (UTN)" aria-label="Sigla" value={uni.sigla} onChange={e => setUni({ ...uni, sigla: e.target.value })} />
          <input className="ui-field" required placeholder="Nombre completo" aria-label="Nombre de la universidad" value={uni.nombre} onChange={e => setUni({ ...uni, nombre: e.target.value })} />
          <button type="submit" className="boton">Agregar universidad</button>
        </form>
      </section>

      <section className="panel admin-bloque">
        <h2>Facultades</h2>
        <ul className="admin-lista">
          {facs.map(f => (
            <li key={f.id}>
              <strong>{f.nombre}</strong>
              <span className="md-tenue">{unis.find(u => u.id === f.universidad_id)?.sigla} · {f.apodos.join(', ') || 'sin apodos'}</span>
              <button type="button" className="ui-link" onClick={() => editar(f)}>Editar</button>
            </li>
          ))}
        </ul>
        <form className="admin-form admin-form-columna" onSubmit={guardarFac}>
          <h3>{editando ? `Editar ${fac.nombre}` : 'Nueva facultad'}</h3>
          <Select ariaLabel="Universidad" value={fac.universidad_id || null} onChange={v => setFac({ ...fac, universidad_id: v })} placeholder="Universidad" options={unis.map(u => ({ value: u.id, label: u.sigla }))} />
          <input className="ui-field" required placeholder="Nombre (Facultad Regional La Plata)" aria-label="Nombre de la facultad" value={fac.nombre} onChange={e => setFac({ ...fac, nombre: e.target.value })} />
          <input className="ui-field" placeholder="Ciudad" aria-label="Ciudad" value={fac.ciudad ?? ''} onChange={e => setFac({ ...fac, ciudad: e.target.value })} />
          <input className="ui-field" placeholder="Apodos, separados por coma: UTN La Plata, FRLP" aria-label="Apodos" value={apodos} onChange={e => setApodos(e.target.value)} />
          <div className="md-acciones">
            {editando && <button type="button" className="boton secundario" onClick={() => { setEditando(null); setFac(FAC_VACIA); setApodos(''); }}>Cancelar</button>}
            <button type="submit" className="boton" disabled={!fac.universidad_id || !fac.nombre.trim()}>{editando ? 'Guardar cambios' : 'Agregar facultad'}</button>
          </div>
        </form>
        {aviso && <p role="status" className={aviso.ok ? 'nota-resultado bien' : 'ui-error'}>{aviso.texto}</p>}
      </section>
    </main>
  );
}
