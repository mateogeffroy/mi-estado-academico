import Link from 'next/link';
import { Barra, Pie } from '../Marco';
import { fechaLarga, postDe } from './posts';

// Marco común de cada artículo: cabecera, cuerpo con tipografía de lectura y autor.
export default function Articulo({ slug, children }: { slug: string; children: React.ReactNode }) {
  const p = postDe(slug);
  return (
    <>
      <Barra />
      <main className="lp-articulo">
        <Link href="/blog" className="lp-volver">Volver al blog</Link>
        <header className="lp-articulo-cabecera">
          <p className="lp-articulo-meta">
            <span className="lp-etiqueta">{p.etiqueta}</span>
            <time dateTime={p.fecha}>{fechaLarga(p.fecha)}</time>
          </p>
          <h1>{p.titulo}</h1>
          <p className="lp-articulo-bajada">{p.descripcion}</p>
        </header>
        <div className="lp-prosa">{children}</div>
        <footer className="lp-autor">
          <span className="lp-autor-iniciales" aria-hidden="true">{p.autor.iniciales}</span>
          <div>
            <strong>{p.autor.nombre}</strong>
            <p>{p.autor.descripcion}</p>
          </div>
        </footer>
      </main>
      <Pie />
    </>
  );
}
