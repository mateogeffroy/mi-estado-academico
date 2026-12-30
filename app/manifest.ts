import type { MetadataRoute } from 'next';

// Lo que necesita el navegador para ofrecer instalar la web como app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mi Estado Académico',
    short_name: 'Mi Estado',
    description: 'Tu plan de estudios, tu horario y tus parciales en un solo lugar.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0e1116',
    theme_color: '#0e1116',
    lang: 'es-AR',
    icons: [
      { src: '/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icono-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
