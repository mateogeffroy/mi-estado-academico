// Cómo se instala la web como app según el dispositivo y el navegador.
// 'boton': el navegador ofrece su propia ventana de instalar (Chromium en
// Android y en compu); 'pasos': hay que hacerlo desde el menú; 'no': ese
// navegador no instala apps web.
export type ComoInstalar =
  | { tipo: 'boton' }
  | { tipo: 'pasos'; donde: string; pasos: string[] }
  | { tipo: 'no'; texto: string };

export function comoInstalar(ua: string, opciones: { hayPrompt: boolean; toquesMac?: boolean }): ComoInstalar {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && !!opciones.toquesMac);
  const android = /Android/.test(ua);
  const firefox = /Firefox|FxiOS/.test(ua);
  const safariMac = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/.test(ua);

  if (ios) {
    return {
      tipo: 'pasos',
      donde: 'En el iPhone o el iPad, desde cualquier navegador:',
      pasos: ['Tocá el botón Compartir (el cuadrado con una flecha hacia arriba).', 'Elegí «Agregar a inicio».', 'Tocá «Agregar».'],
    };
  }
  if (opciones.hayPrompt) return { tipo: 'boton' };
  if (android && firefox) {
    return { tipo: 'pasos', donde: 'En Firefox:', pasos: ['Tocá el menú (los tres puntos).', 'Elegí «Instalar» o «Agregar a la pantalla de inicio».'] };
  }
  if (android) {
    return { tipo: 'pasos', donde: 'En tu navegador:', pasos: ['Tocá el menú (los tres puntos).', 'Elegí «Instalar app» o «Agregar a la pantalla de inicio».'] };
  }
  if (firefox) {
    return { tipo: 'no', texto: 'Firefox en la compu no instala apps web. Abrí la página en Chrome, Edge o Brave y vas a poder instalarla.' };
  }
  if (safariMac) {
    return { tipo: 'pasos', donde: 'En Safari (macOS Sonoma o más nuevo):', pasos: ['Abrí el menú «Archivo».', 'Elegí «Agregar al Dock».'] };
  }
  return {
    tipo: 'pasos',
    donde: 'En tu navegador:',
    pasos: ['Buscá el ícono de instalar al final de la barra de direcciones,', 'o abrí el menú del navegador y elegí «Instalar Mi Estado Académico».'],
  };
}
