import Link from 'next/link';

// Función paga simulada: se muestra con candado y lleva a /pro, que dice
// "próximamente". No hay cobro ni control de acceso todavía.
export default function ProLock({ titulo, descripcion }: { titulo: string; descripcion: string }) {
  return (
    <div className="pro-lock">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      </svg>
      <div className="pro-lock-texto">
        <strong>{titulo} <span className="pro-chip">Pro</span></strong>
        <span>{descripcion}</span>
      </div>
      <Link href="/pro" className="ui-link">Pasate a Pro</Link>
    </div>
  );
}
