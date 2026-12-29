import type { Metadata } from 'next';
import Script from 'next/script';
import 'lenis/dist/lenis.css';
import '../(app)/globals.css';
import './landing.css';
import { ThemeProvider } from '../../src/components/ThemeProvider';

const descripcion =
  'Seguí tu plan de estudios materia por materia: correlativas, horario sin superposiciones, parciales y finales, y el camino más corto para recibirte.';

export const metadata: Metadata = {
  metadataBase: new URL('https://miestadoacademico.com.ar'),
  title: 'Mi Estado Académico: tu carrera, materia por materia',
  applicationName: 'Mi Estado Académico',
  description: descripcion,
  alternates: { canonical: '/' },
  icons: { icon: '/icon.png', apple: '/icon.png' },
  openGraph: {
    title: 'Mi Estado Académico',
    description: descripcion,
    url: 'https://miestadoacademico.com.ar',
    siteName: 'Mi Estado Académico',
    images: [{ url: '/icon.png', width: 800, height: 800 }],
    locale: 'es_AR',
    type: 'website',
  },
};

// En computadora la landing se ve igual en cualquier resolución: se diseña a
// 1440 px de ancho y se escala en proporción al ancho de la ventana (zoom).
// Por debajo de 1100 px no se escala y entra el diseño de celular y tablet.
// Corre antes de pintar para que no salte; --zoom corrige las alturas en vh.
const ESCALA = `(function(){var h=document.documentElement;function e(){var w=window.innerWidth,z=w>=1100?w/1440:1;h.style.setProperty('--lp-zoom',z);h.style.setProperty('--zoom',z);}e();window.addEventListener('resize',e);})();`;

// Root layout propio: la landing no carga la sesión ni los datos del plan.
// Usa los estilos y el tema de la app (oscuro por defecto, con botón para el claro).
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="lp-html" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ESCALA }} />
      </head>
      <body className="lp-body">
        <Script
          id="adsbygoogle-init"
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3038983835600086"
        />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
