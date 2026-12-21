import type { Metadata } from 'next';
import Script from 'next/script';
import { Syne, Instrument_Sans } from 'next/font/google';
import 'lenis/dist/lenis.css';
import './landing.css';
import ScrollSuave from './ScrollSuave';

const display = Syne({ subsets: ['latin'], weight: ['700', '800'], variable: '--lp-display' });
const texto = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--lp-texto' });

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

// Root layout propio: la landing no carga la sesión ni los datos del plan.
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${display.variable} ${texto.variable}`}>
      <body className="lp-body">
        <Script
          id="adsbygoogle-init"
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3038983835600086"
        />
        <ScrollSuave />
        {children}
      </body>
    </html>
  );
}
