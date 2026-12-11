// El logo: birrete, flecha curva en ascenso y libro abierto liso. Debajo de
// cada hoja, el azul oscuro hace de espesor del libro. La flecha toma
// --logo-flecha: blanca en el tema oscuro, oscura en el claro.
export default function LogoIcono({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="logo-icono">
      <path d="M27 26 V37 Q50 46 73 37 V26 L50 34 Z" fill="#1f6fd6" />
      <path d="M50 6 L90 20 L50 34 L10 20 Z" fill="#2a8af9" />
      <path d="M5 69 Q30 62 48.5 74 V96 Q30 86 5 91 Z" fill="#1f6fd6" />
      <path d="M95 69 Q70 62 51.5 74 V96 Q70 86 95 91 Z" fill="#1f6fd6" />
      <path d="M5 65 Q30 58 48.5 70 V92 Q30 82 5 87 Z" fill="#2a8af9" />
      <path d="M95 65 Q70 58 51.5 70 V92 Q70 82 95 87 Z" fill="#2a8af9" />
      <g fill="var(--logo-flecha, #fff)" stroke="var(--logo-flecha, #fff)" strokeWidth="2" strokeLinejoin="round">
        <path d="M9 62 Q50 60 74 46 L78 54 Q52 67 9 64 Z" />
        <path d="M88 42.9 L81 58.6 L71 41.4 Z" />
      </g>
    </svg>
  );
}
