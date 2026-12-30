// Qué horas mostrar en la grilla semanal: solo las franjas con clases, con
// los huecos largos (libres todos los días) plegados en una línea.

export interface Tramo { inicio: number; fin: number } // minutos desde las 00:00

export const HUECO_MINIMO = 120; // minutos libres para plegar
export const ALTO_PLIEGUE = 28; // px
const MAX_PX_HORA = 72;
const MIN_PX_HORA = 24;
export const DIA_COMPLETO: Tramo = { inicio: 8 * 60, fin: 24 * 60 };

export function calcularTramos(bloques: { inicio: number; fin: number }[]): Tramo[] {
  if (bloques.length === 0) return [DIA_COMPLETO];
  const redondeados = bloques
    .map(b => ({ inicio: Math.floor(b.inicio / 60) * 60, fin: Math.ceil(b.fin / 60) * 60 }))
    .sort((a, b) => a.inicio - b.inicio);
  const tramos: Tramo[] = [];
  for (const t of redondeados) {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && t.inicio - ultimo.fin < HUECO_MINIMO) ultimo.fin = Math.max(ultimo.fin, t.fin);
    else tramos.push({ ...t });
  }
  return tramos;
}

// Todo el día: de las 8 (o antes, si hay clases antes) a las 24 (o después).
export const diaCompleto = (bloques: { inicio: number; fin: number }[]): Tramo[] => [{
  inicio: Math.min(DIA_COMPLETO.inicio, ...bloques.map(b => Math.floor(b.inicio / 60) * 60)),
  fin: Math.max(DIA_COMPLETO.fin, ...bloques.map(b => Math.ceil(b.fin / 60) * 60)),
}];

export function pxPorHora(tramos: Tramo[], altoDisponible: number): number {
  const horas = tramos.reduce((s, t) => s + (t.fin - t.inicio) / 60, 0);
  const pliegues = (tramos.length - 1) * ALTO_PLIEGUE;
  return Math.max(MIN_PX_HORA, Math.min(MAX_PX_HORA, (altoDisponible - pliegues) / horas));
}

// Posición vertical (px) de un minuto del día; null si cae en un hueco plegado.
export function escala(tramos: Tramo[], pxHora: number) {
  const pxMin = pxHora / 60;
  const offsets: number[] = [];
  let y = 0;
  for (const t of tramos) { offsets.push(y); y += (t.fin - t.inicio) * pxMin + ALTO_PLIEGUE; }
  const alto = y - ALTO_PLIEGUE;
  const pos = (min: number): number | null => {
    const i = tramos.findIndex(t => min >= t.inicio && min <= t.fin);
    return i < 0 ? null : offsets[i] + (min - tramos[i].inicio) * pxMin;
  };
  // Pliegues: dónde se dibujan y qué horas esconden.
  const pliegues = tramos.slice(1).map((t, i) => ({ top: offsets[i + 1] - ALTO_PLIEGUE, desde: tramos[i].fin, hasta: t.inicio }));
  return { pos, alto, pliegues, pxMin };
}
