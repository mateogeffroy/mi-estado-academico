import Link from 'next/link';
import { careersRegistry } from '../../../src/lib/data/registry';
import * as Sistemas from '../../../src/lib/data/utn/sistemas-2023';
import Tablero from './Tablero';

// En el dominio principal "Entrar" lleva a /login, que se redirige a la app
// (ver next.config.ts). En localhost es la ruta de la app directamente.
const ENTRAR = '/login';

const universidades = Object.values(careersRegistry).reduce<Record<string, { nombre: string; plan: string }[]>>((acc, c) => {
  const { universidad, nombre, plan } = c.careerInfo;
  (acc[universidad] ??= []).push({ nombre, plan });
  return acc;
}, {});

const materias = Sistemas.SUBJECTS.map((m) => ({ id: m.id, nombre: m.name, nivel: m.level }));

export default function Presentacion() {
  return (
    <>
      <header className="lp-barra">
        <Link href="/" className="lp-marca">
          <img src="/icon.png" alt="" width={28} height={28} />
          Mi Estado Académico
        </Link>
        <a href={ENTRAR} className="lp-entrar-chico">Entrar</a>
      </header>

      <main>
        <section className="lp-hero">
          <h1 className="lp-titular">Tu carrera,<br /> materia por<br /> materia.</h1>
          <div className="lp-hero-pie">
            <p className="lp-bajada">
              Marcás lo que aprobaste y lo que estás cursando. La app te dice qué podés cursar,
              arma tu horario sin que se pisen las materias y calcula cuándo te recibís.
            </p>
            <div className="lp-cta">
              <a href={ENTRAR} className="lp-boton">Entrar a la app</a>
              <span>Gratis, con tu cuenta de Google o tu email.</span>
            </div>
          </div>
        </section>

        <Tablero materias={materias} titulo={Sistemas.careerInfo.tituloFinal} />

        <section className="lp-funciones" aria-labelledby="lp-funciones-titulo">
          <h2 id="lp-funciones-titulo" className="lp-h2">Para cada cuatrimestre</h2>

          <article className="lp-funcion">
            <div className="lp-funcion-texto">
              <h3>Un horario donde nada se pisa</h3>
              <p>
                Elegís las materias del cuatrimestre y la app busca comisiones que no se superpongan.
                Si dos chocan, te avisa y te propone otra combinación.
              </p>
            </div>
            <div className="lp-hoja lp-semana" aria-hidden="true">
              {['Lun', 'Mar', 'Mié', 'Jue', 'Vie'].map((d) => <span key={d} className="lp-dia">{d}</span>)}
              <span className="lp-clase" style={{ gridColumn: 1, gridRow: '2 / 4' }}>Simulación<small>S42</small></span>
              <span className="lp-clase b" style={{ gridColumn: 2, gridRow: '3 / 5' }}>Investigación Operativa<small>S41</small></span>
              <span className="lp-clase c" style={{ gridColumn: 3, gridRow: '2 / 4' }}>Administración de SI<small>S42</small></span>
              <span className="lp-clase b" style={{ gridColumn: 4, gridRow: '4 / 6' }}>Protocolos<small>S51</small></span>
              <span className="lp-clase c" style={{ gridColumn: 5, gridRow: '2 / 4' }}>Tecnologías para la Industria<small>S51</small></span>
              <p className="lp-aviso">Protocolos en S52 se pisaba con Simulación. Te pasamos a S51.</p>
            </div>
          </article>

          <article className="lp-funcion">
            <div className="lp-funcion-texto">
              <h3>El camino más corto al título</h3>
              <p>
                El Roadmap prueba combinaciones y te muestra en qué orden cursar para terminar antes,
                qué materia no podés postergar y cuántas electivas te faltan. En Sistemas de la UTN
                también aprovecha el plan de 30 horas.
              </p>
            </div>
            <ol className="lp-hoja lp-camino" aria-hidden="true">
              <li><b>1C 2027</b><span>Simulación</span><em className="p1">Crítica</em></li>
              <li><b>1C 2027</b><span>Investigación Operativa</span><em className="p2">Importante</em></li>
              <li><b>2C 2027</b><span>Tecnologías de Automatización</span><em className="p3">Flexible</em></li>
              <li><b>1C 2028</b><span>Proyecto Final</span><em className="p1">Crítica</em></li>
              <li className="lp-camino-fin">Terminás de cursar en el 2º cuatrimestre de 2028</li>
            </ol>
          </article>

          <article className="lp-funcion">
            <div className="lp-funcion-texto">
              <h3>Parciales y finales a la vista</h3>
              <p>
                Cargás las fechas de parciales, entregas y mesas de final. Al abrir la app ves lo que
                tenés hoy y cuánto falta para lo próximo.
              </p>
            </div>
            <ul className="lp-hoja lp-eventos" aria-hidden="true">
              <li><time>14<small>nov</small></time><span>Parcial de Simulación</span><em>faltan 3 días</em></li>
              <li><time>21<small>nov</small></time><span>Entrega del TP de Protocolos</span><em>faltan 10 días</em></li>
              <li><time>9<small>dic</small></time><span>Final de Investigación Operativa</span><em>faltan 28 días</em></li>
            </ul>
          </article>
        </section>

        <section className="lp-planes" aria-labelledby="lp-planes-titulo">
          <h2 id="lp-planes-titulo" className="lp-h2">Planes que ya están cargados</h2>
          <div className="lp-planes-grilla">
            {Object.entries(universidades).map(([u, carreras]) => (
              <div key={u}>
                <h3>{u}</h3>
                <ul>{carreras.map((c) => <li key={c.nombre + c.plan}>{c.nombre} <span>{c.plan}</span></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="lp-planes-nota">¿No está tu carrera? Escribinos desde la app y la sumamos.</p>
        </section>

        <section className="lp-cierre">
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
