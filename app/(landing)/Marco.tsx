import Link from 'next/link';

// En el dominio principal "Entrar" lleva a /login, que se redirige a la app
// (ver next.config.ts). En localhost es la ruta de la app directamente.
export const ENTRAR = '/login';

export function Barra() {
  return (
    <header className="lp-barra">
      <Link href="/" className="lp-marca">
        <img src="/icon.png" alt="" width={28} height={28} />
        Mi Estado Académico
      </Link>
      <nav className="lp-barra-nav" aria-label="Principal">
        <Link href="/blog">Blog</Link>
        <a href={ENTRAR} className="lp-entrar-chico">Entrar</a>
      </nav>
    </header>
  );
}

export function Pie() {
  return (
    <footer className="lp-pie">
      <span>© {new Date().getFullYear()} Mateo Geffroy</span>
      <nav aria-label="Legales">
        <Link href="/blog">Blog</Link>
        <a href="/terminos">Términos</a>
        <a href="/privacidad">Privacidad</a>
        <a href="https://cafecito.app/mateogeffroy" target="_blank" rel="noopener noreferrer">Invitame un cafecito</a>
      </nav>
    </footer>
  );
}
