import type { Metadata } from 'next';
import Link from 'next/link';
import { Barra, Pie } from '../Marco';
import { POSTS, fechaLarga } from './posts';

export const metadata: Metadata = {
  title: 'Blog | Mi Estado Académico',
  description: 'Guías sobre planes de estudio y correlativas, y cómo se construye Mi Estado Académico.',
  alternates: { canonical: '/blog' },
};

export default function Blog() {
  return (
    <>
      <Barra />
      <main className="lp-blog">
        <h1 className="lp-titular chico">Blog</h1>
        <p className="lp-bajada">Guías para organizar la carrera y notas sobre cómo se construye la app.</p>
        <ol className="lp-posts">
          {POSTS.map((p) => (
            <li key={p.slug}>
              <Link href={`/blog/${p.slug}`} className="lp-post">
                <p className="lp-articulo-meta">
                  <span className="lp-etiqueta">{p.etiqueta}</span>
                  <time dateTime={p.fecha}>{fechaLarga(p.fecha)}</time>
                </p>
                <h2>{p.titulo}</h2>
                <p>{p.descripcion}</p>
                <span className="lp-post-autor">{p.autor.nombre}</span>
              </Link>
            </li>
          ))}
        </ol>
      </main>
      <Pie />
    </>
  );
}
