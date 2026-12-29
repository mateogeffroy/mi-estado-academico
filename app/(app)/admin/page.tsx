'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../../src/lib/supabase';
import Select from '../../../src/components/ui/Select';
import { useAdmin } from './useAdmin';

interface Fila { id: string; nombre: string; facultad_id: string; publicado: boolean; updated_at: string }
interface Fac { id: string; nombre: string; universidad_id: string }

export default function AdminPage() {
  const { rol, cargando } = useAdmin();
  const [planes, setPlanes] = useState<Fila[]>([]);
  const [facultades, setFacultades] = useState<Fac[]>([]);
  const [admins, setAdmins] = useState<{ user_id: string; facultad_id: string | null }[]>([]);
  const [email, setEmail] = useState('');
  const [facultadAdmin, setFacultadAdmin] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const cargar = () => Promise.all([
    supabase.from('planes').select('id, nombre, facultad_id, publicado, updated_at').order('nombre'),
    supabase.from('facultades').select('id, nombre, universidad_id').order('nombre'),
    supabase.from('administradores').select('user_id, facultad_id'),
  ]).then(([p, f, a]) => { setPlanes(p.data ?? []); setFacultades(f.data ?? []); setAdmins(a.data ?? []); });
  useEffect(() => { if (!cargando) cargar(); }, [cargando]);

  if (cargando) return <main className="pantalla"><p className="vacio-sub">Cargando…</p></main>;
  const esSuper = rol === 'super';
  const visibles = esSuper ? facultades : facultades.filter(f => f.id === rol);
  const nombreFac = (id: string | null) => (id ? facultades.find(f => f.id === id)?.nombre ?? id : 'Superadmin');

  const darAlta = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.rpc('agregar_administrador', { email: email.trim(), facultad: facultadAdmin || null });
    setAviso(error ? { ok: false, texto: error.message } : { ok: true, texto: `Listo: ${email.trim()} administra ${nombreFac(facultadAdmin || null)}.` });
    if (!error) { setEmail(''); cargar(); }
  };

  return (
    <main className="pantalla admin">
      <header className="pantalla-cabecera">
        <div>
          <h1 className="logo">Panel de <span>administración</span></h1>
          <p className="pantalla-sub">{esSuper ? 'Superadmin: todas las facultades.' : `Administrás ${nombreFac(rol)}.`}</p>
        </div>
        {esSuper && <Link href="/admin/facultades" className="boton secundario">Universidades y facultades</Link>}
      </header>

      {visibles.map(f => (
        <section key={f.id} className="panel admin-bloque">
          <div className="admin-bloque-cabeza">
            <h2>{f.nombre}</h2>
            <Link href={`/admin/planes/nuevo?facultad=${f.id}`} className="boton secundario">Nuevo plan</Link>
          </div>
          <ul className="admin-lista">
            {planes.filter(p => p.facultad_id === f.id).map(p => (
              <li key={p.id}>
                <Link href={`/admin/planes/${p.id}`} className="ui-link">{p.nombre}</Link>
                <span className="md-tenue">{p.id}</span>
                <span className={p.publicado ? 'admin-estado publicado' : 'admin-estado'}>{p.publicado ? 'Publicado' : 'Borrador'}</span>
              </li>
            ))}
            {!planes.some(p => p.facultad_id === f.id) && <li className="vacio-sub">Todavía no tiene planes.</li>}
          </ul>
        </section>
      ))}
      {esSuper && !facultades.length && <p className="vacio-sub">No hay facultades. Creá la primera en <Link href="/admin/facultades" className="ui-link">Universidades y facultades</Link>.</p>}

      {esSuper && (
        <section className="panel admin-bloque">
          <h2>Administradores</h2>
          <ul className="admin-lista">
            {admins.map(a => <li key={a.user_id}><span className="md-tenue">{a.user_id}</span><span>{nombreFac(a.facultad_id)}</span></li>)}
          </ul>
          <form className="admin-form" onSubmit={darAlta}>
            <input className="ui-field" type="email" required placeholder="Mail de una cuenta ya registrada" value={email} onChange={e => setEmail(e.target.value)} aria-label="Mail del administrador" />
            <Select ariaLabel="Facultad que administra" value={facultadAdmin || null} onChange={setFacultadAdmin} placeholder="Elegí la facultad" options={facultades.map(f => ({ value: f.id, label: f.nombre }))} />
            <button type="submit" className="boton" disabled={!email.trim() || !facultadAdmin}>Dar de alta</button>
          </form>
          {aviso && <p role="status" className={aviso.ok ? 'nota-resultado bien' : 'ui-error'}>{aviso.texto}</p>}
        </section>
      )}
    </main>
  );
}
