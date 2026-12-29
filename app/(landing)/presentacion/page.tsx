import Link from 'next/link';
import Sistemas from '../../../supabase/catalogo/planes/utn-sistemas-2023.json';
import LogoIcono from '../../../src/components/shell/LogoIcono';
import Garabatos from './Garabatos';
import Modulos from './Modulos';
import PlanesCargados from './PlanesCargados';
import Tablero from './Tablero';

// En el dominio principal "Entrar" lleva a /login, que se redirige a la app
// (ver next.config.ts). En localhost es la ruta de la app directamente.
const ENTRAR = '/login';

const materias = Sistemas.SUBJECTS.map((m) => ({ id: m.id, nombre: m.name, nivel: m.level }));

export default function Presentacion() {
  return (
    <>
      <Garabatos />
      <header className="lp-sec lp-barra">
        <Link href="/" className="shell-logo" aria-label="Mi Estado Académico, inicio">
          <LogoIcono size={42} />
          <span className="logo shell-logo-texto">
            <span>Mi Estado</span>
            <span className="shell-logo-acento">Académico</span>
          </span>
        </Link>
        <a href={ENTRAR} className="lp-entrar-chico">Entrar</a>
      </header>

      <main>
        <section className="lp-sec lp-hero">
          <h1 className="lp-titular">Tu carrera,<br /> materia por<br /> materia.</h1>
          <div className="lp-hero-pie">
            <p className="lp-bajada">
              Marcás lo que aprobaste y lo que estás cursando. La app te dice qué podés cursar,
              arma tu horario sin que se pisen las materias y te recuerda parciales, entregas y finales.
            </p>
            <div className="lp-cta">
              <a href={ENTRAR} className="lp-boton">Entrar a la app</a>
              <span>Gratis, con tu cuenta de Google o tu email.</span>
            </div>
          </div>
        </section>

        <Tablero materias={materias} titulo={Sistemas.careerInfo.tituloFinal} />

        <section className="lp-sec lp-funciones" aria-labelledby="lp-funciones-titulo">
          <h2 id="lp-funciones-titulo" className="lp-h2">Qué tiene la app</h2>
          <Modulos />
        </section>

        <section className="lp-sec lp-planes" aria-labelledby="lp-planes-titulo">
          <h2 id="lp-planes-titulo" className="lp-h2">Planes que ya están cargados</h2>
          <PlanesCargados />
          <p className="lp-planes-nota">¿No está tu facultad o tu carrera? Pedila en Instagram, en <a href="https://www.instagram.com/miestadoacademico.com.ar/" target="_blank" rel="noopener noreferrer">@miestadoacademico.com.ar</a>.</p>
        </section>

        <section className="lp-sec lp-cierre">
          <h2 className="lp-titular chico">Tu plan, al día.</h2>
          <a href={ENTRAR} className="lp-boton">Entrar a la app</a>
        </section>
      </main>

      <footer className="lp-pie">
        <span>© {new Date().getFullYear()} Mateo Geffroy</span>
        <nav aria-label="Legales">
          <a href="/terminos">Términos</a>
          <a href="/privacidad">Privacidad</a>
          <a href="https://cafecito.app/mateogeffroy" target="_blank" rel="noopener noreferrer">Invitame un cafecito</a>
        </nav>
      </footer>
    </>
  );
}
