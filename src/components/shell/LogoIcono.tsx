// El logo: birrete, flecha curva en ascenso y libro abierto, en tres franjas
// celeste, blanca y celeste, como la bandera. Debajo de cada hoja, el azul
// oscuro hace de lomo/espesor del libro. La flecha toma --logo-flecha:
// blanca en el tema oscuro, oscura en el claro, donde el blanco no se vería.
export default function LogoIcono({ size = 42 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 102" width={size} height={size} aria-hidden="true" className="logo-icono">
      <path d="M24 26 V36 Q50 46 76 36 V26 L50 35 Z" fill="#1f6fd6" />
      <path d="M50 4 L92 19 L50 34 L8 19 Z" fill="#2a8af9" />
      <g fill="var(--logo-flecha, #fff)" stroke="var(--logo-flecha, #fff)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 60 Q38 61 61 49" fill="none" strokeWidth="8.5" />
        <path d="M81 38.5 L65.8 58.1 L56.2 40.1 Z" strokeWidth="3" />
      </g>
      <path d="M5 74 Q29 67 48.5 77 V100 Q29 91 5 97 Z" fill="#1f6fd6" />
      <path d="M95 74 Q71 67 51.5 77 V100 Q71 91 95 97 Z" fill="#1f6fd6" />
      <path d="M8 70 Q30 63 48.5 73 V95 Q30 86 8 92 Z" fill="#2a8af9" />
      <path d="M92 70 Q70 63 51.5 73 V95 Q70 86 92 92 Z" fill="#2a8af9" />
    </svg>
  );
}
