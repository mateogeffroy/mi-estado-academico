// El logo: birrete, libro abierto y una flecha en ascenso. La flecha toma
// --logo-flecha: blanca en el tema oscuro, oscura en el claro, donde el
// blanco no se vería.
export default function LogoIcono({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="logo-icono">
      <path d="M24 33 V47 Q50 59 76 47 V33 L50 44 Z" fill="#1f6fd6" />
      <path d="M50 8 L92 25 L50 42 L8 25 Z" fill="#2a8af9" />
      <path d="M8 66 Q30 59 48.5 69 V93 Q30 83 8 89 Z" fill="#2a8af9" />
      <path d="M92 66 Q70 59 51.5 69 V93 Q70 83 92 89 Z" fill="#2a8af9" />
      <g fill="var(--logo-flecha, #fff)" stroke="var(--logo-flecha, #fff)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 81 Q50 76 79 53" strokeWidth="6" fill="none" />
        <path d="M88.5 45 L83.6 59.5 L73.7 47.2 Z" strokeWidth="2" />
      </g>
    </svg>
  );
}
