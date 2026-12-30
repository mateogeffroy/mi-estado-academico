// Íconos de trazo compartidos (en vez de caracteres como ✕ ‹ › + ✓).
const Icono = ({ size = 18, d, ancho = 2 }: { size?: number; d: string; ancho?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={ancho} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function IconoCerrar({ size }: { size?: number }) {
  return <Icono size={size} d="M6 6l12 12M18 6L6 18" />;
}
export const IconoAnterior = ({ size }: { size?: number }) => <Icono size={size} d="m15 6-6 6 6 6" />;
export const IconoSiguiente = ({ size }: { size?: number }) => <Icono size={size} d="m9 6 6 6-6 6" />;
export const IconoMas = ({ size = 16 }: { size?: number }) => <Icono size={size} d="M12 5v14M5 12h14" ancho={2.2} />;
export const IconoCheck = ({ size = 14 }: { size?: number }) => <Icono size={size} d="m5 12.5 4.5 4.5L19 7.5" ancho={2.6} />;
export const IconoReloj = ({ size = 16 }: { size?: number }) => <Icono size={size} d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2" />;
export const IconoLapiz = ({ size = 15 }: { size?: number }) => <Icono size={size} d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />;
