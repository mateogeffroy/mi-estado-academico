import { describe, expect, it } from 'vitest';
import { comoInstalar } from './comoInstalar';

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  androidFirefox: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  winFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

describe('comoInstalar', () => {
  it('en iPhone siempre son pasos, aunque sea Chrome', () => {
    expect(comoInstalar(UA.iphoneSafari, { hayPrompt: false }).tipo).toBe('pasos');
    expect(comoInstalar(UA.iphoneChrome, { hayPrompt: false }).tipo).toBe('pasos');
  });
  it('un iPad que se presenta como Mac se reconoce por la pantalla táctil', () => {
    const r = comoInstalar(UA.ipad, { hayPrompt: false, toquesMac: true });
    expect(r.tipo === 'pasos' && r.donde).toMatch(/iPhone o el iPad/);
  });
  it('con la ventana del navegador disponible, es un botón', () => {
    expect(comoInstalar(UA.androidChrome, { hayPrompt: true }).tipo).toBe('boton');
    expect(comoInstalar(UA.macChrome, { hayPrompt: true }).tipo).toBe('boton');
  });
  it('Firefox en Android instala desde el menú; en la compu no instala', () => {
    expect(comoInstalar(UA.androidFirefox, { hayPrompt: false }).tipo).toBe('pasos');
    expect(comoInstalar(UA.winFirefox, { hayPrompt: false }).tipo).toBe('no');
  });
  it('Safari en Mac usa Agregar al Dock', () => {
    const r = comoInstalar(UA.macSafari, { hayPrompt: false });
    expect(r.tipo === 'pasos' && r.pasos.join(' ')).toMatch(/Agregar al Dock/);
  });
  it('Chrome en compu sin la ventana todavía explica dónde está el ícono', () => {
    expect(comoInstalar(UA.macChrome, { hayPrompt: false }).tipo).toBe('pasos');
  });
});
