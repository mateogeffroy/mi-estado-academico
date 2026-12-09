import type { Metadata } from 'next';
import './globals.css';
import { PlanProvider } from '../src/context/PlanContext';
import LayoutClient from '../src/components/LayoutClient';
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { ThemeProvider } from '../src/components/ThemeProvider';

export const metadata: Metadata = {
  title: 'Mi Estado Académico',
  applicationName: 'Mi Estado Académico',
  description: 'Gestión inteligente, trazabilidad absoluta y control total de tu carrera universitaria. Organizá tus horarios, calculá tu promedio y llevá el seguimiento de tu plan de estudios.',
  appleWebApp: {
    title: 'Mi Estado Académico',
    capable: true,
  },
  icons: {
    icon: '/icon.png',
    apple: '/icon.png',
  },
  openGraph: {
    title: 'Mi Estado Académico',
    description: 'Tu herramienta para gestionar tu cursada.',
    url: 'https://miestadoacademico.com.ar',
    siteName: 'Mi Estado Académico',
    images: [
      {
        url: '/icon.png',
        width: 800,
        height: 800,
      },
    ],
    locale: 'es_AR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
  panel,
}: {
  children: React.ReactNode;
  panel: React.ReactNode;
}) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body style={{ position: 'relative' }}>
        
        <Script
          id="adsbygoogle-init"
          strategy="afterInteractive" 
          crossOrigin="anonymous"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3038983835600086"
        />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <PlanProvider>
            <LayoutClient>
              {children}
              {panel}
            </LayoutClient>
          </PlanProvider>
        </ThemeProvider>

        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}