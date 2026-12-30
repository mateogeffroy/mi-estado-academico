'use client';

import { useSyncExternalStore } from 'react';

// El navegador avisa una sola vez, apenas carga, que se puede instalar
// (beforeinstallprompt). Se escucha al importar el módulo para no perderlo
// si llega antes de que se monte la app.
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const INSTALADA = 'app_instalada';
let prompt: EventoInstalar | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach(o => o());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); // la ofrecemos nosotros, no la barrita del navegador
    prompt = e as EventoInstalar;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    localStorage.setItem(INSTALADA, '1');
    prompt = null;
    avisar();
  });
}

const suscribir = (o: () => void) => { oyentes.add(o); return () => { oyentes.delete(o); }; };

// Abierta como app instalada (o ya instalada desde este navegador): ni la
// oferta ni el botón tienen sentido.
export function esApp(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
    || localStorage.getItem(INSTALADA) === '1';
}

export function useInstalar() {
  const hayPrompt = useSyncExternalStore(suscribir, () => prompt !== null, () => false);
  const app = useSyncExternalStore(suscribir, esApp, () => true);
  const instalar = async () => {
    if (!prompt) return;
    await prompt.prompt();
    // El evento sirve una sola vez; si la rechaza, el navegador lo vuelve a
    // mandar en otra visita y el botón sigue ahí para reintentar.
    prompt = null;
    avisar();
  };
  return { hayPrompt, esApp: app, instalar };
}
