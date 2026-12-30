import Barra from './Barra';
import Garabatos from './Garabatos';
import Modulos, { Celular } from './Modulos';
import PlanesCargados from './PlanesCargados';
import Tablero from './Tablero';

// En el dominio principal "Entrar" lleva a /login, que se redirige a la app
// (ver next.config.ts). En localhost es la ruta de la app directamente.
const ENTRAR = '/login';

export default function Presentacion() {
  return (
    <>
      <Garabatos />
      <Barra entrar={ENTRAR} />

      <main>
        <section className="lp-sec lp-hero">
          <h1 className="lp-titular">La gestión de tu<br /> carrera universitaria,<br /> en un solo lugar.</h1>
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

        <Tablero />

        <section className="lp-sec lp-funciones" aria-labelledby="lp-funciones-titulo">
          <h2 id="lp-funciones-titulo" className="lp-h2">Qué tiene la app</h2>
          <Modulos />
        </section>

        <section className="lp-sec lp-movil" aria-labelledby="lp-movil-titulo">
          <div className="lp-funcion-texto">
            <h2 id="lp-movil-titulo" className="lp-h2">También en el celular</h2>
            <p>
              La misma app desde el navegador del celular, sin instalar nada: las clases de hoy,
              lo próximo que rendís y tu plan, siempre a mano. Lo que marcás en la compu aparece en el
              celular y al revés.
            </p>
          </div>
          <Celular />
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
