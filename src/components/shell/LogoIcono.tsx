// El logo: birrete, flecha en ascenso y libro abierto, en tres franjas
// celeste, blanca y celeste, como la bandera. La flecha toma --logo-flecha:
// blanca en el tema oscuro, oscura en el claro, donde el blanco no se vería.
export default function LogoIcono({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="logo-icono">
      <path d="M24 26 V36 Q50 46 76 36 V26 L50 35 Z" fill="#1f6fd6" />
      <path d="M50 4 L92 19 L50 34 L8 19 Z" fill="#2a8af9" />
      <g fill="var(--logo-flecha, #fff)" stroke="var(--logo-flecha, #fff)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 60 L66 50.5" strokeWidth="9" />
        <path d="M90 46 L68 61 L63 40 Z" strokeWidth="3" />
      </g>
      <path d="M8 70 Q30 64 48.5 73 V96 Q30 87 8 92 Z" fill="#2a8af9" />
      <path d="M92 70 Q70 64 51.5 73 V96 Q70 87 92 92 Z" fill="#2a8af9" />
    </svg>
  );
}
