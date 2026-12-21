import type { Metadata } from 'next';

export interface Autor { nombre: string; iniciales: string; descripcion: string }
export interface Post {
  slug: string;
  titulo: string;
  descripcion: string;
  fecha: string; // ISO
  etiqueta: 'Guía' | 'Desarrollo';
  autor: Autor;
}

const MATEO: Autor = {
  nombre: 'Mateo Arturo Geffroy',
  iniciales: 'MG',
  descripcion: 'Creador de Mi Estado Académico. Analista de Sistemas y estudiante de Ingeniería en Sistemas de Información (UTN-FRLP).',
};
const SIMON: Autor = {
  nombre: 'Simón Ocampo',
  iniciales: 'SO',
  descripcion: 'Analista en Sistemas, desarrollador full-stack y estudiante de Ingeniería en Sistemas de Información (UTN-FRLP).',
};

// Del más nuevo al más viejo: así se listan en /blog.
export const POSTS: Post[] = [
  {
    slug: 'creando-frontend',
    titulo: 'Creando frontends premium con Antigravity y skills',
    descripcion: 'Una guía para transformar los diseños genéricos de IA en interfaces estéticas y originales usando skills de desarrollo.',
    fecha: '2026-03-30',
    etiqueta: 'Desarrollo',
    autor: SIMON,
  },
  {
    slug: 'correlatividades',
    titulo: 'Correlatividades UTN: el mapa para no trabarte',
    descripcion: 'Elegir mal una materia te puede costar un año. Los cuellos de botella del Plan 2023 de Ingeniería en Sistemas en la UTN FRLP.',
    fecha: '2026-03-17',
    etiqueta: 'Guía',
    autor: MATEO,
  },
  {
    slug: 'como-se-hizo',
    titulo: 'Detrás del código: cómo construí Mi Estado Académico',
    descripcion: 'Las tecnologías, los desafíos y la historia de cómo nació esta herramienta para estudiantes universitarios.',
    fecha: '2026-03-16',
    etiqueta: 'Desarrollo',
    autor: MATEO,
  },
];

export const postDe = (slug: string) => POSTS.find((p) => p.slug === slug)!;

export const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });

export const metadataDe = (slug: string): Metadata => {
  const p = postDe(slug);
  return {
    title: `${p.titulo} | Mi Estado Académico`,
    description: p.descripcion,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { title: p.titulo, description: p.descripcion, type: 'article', publishedTime: p.fecha, authors: [p.autor.nombre] },
  };
};
