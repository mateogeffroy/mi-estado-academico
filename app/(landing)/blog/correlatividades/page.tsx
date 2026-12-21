import Articulo from '../Articulo';
import { metadataDe } from '../posts';

export const metadata = metadataDe('correlatividades');

export default function Correlatividades() {
  return (
    <Articulo slug="correlatividades">
      <p>Elegir qué cursar no es solo cuestión de gustos. En Ingeniería en Sistemas de Información (Plan 2023), una materia mal elegida o un final colgado puede costarte un año entero de cursada. En este post, analizamos los &quot;cuellos de botella&quot; reales basados en la experiencia de trinchera.</p>
      <p>Quiero aclarar que este post es solamente las materias que mi experiencia y la de compañeros nos han demorado en algún trayecto de la carrera, no es un post que tenga la intención de provocar miedo o angustia por una materia. Todas las materias son espacios en los que podés crecer como profesional y es importante recalcar que cada persona es un mundo, lo que a uno se le hace fácil, al otro se le dificulta.</p>

      <h2>1er nivel</h2>
      <h3>Algoritmos y Estructuras de Datos</h3>
      <p>Es la madre de la programación. Si no la aprobás (o firmás la cursada), te quedás fuera de la rama de desarrollo en 2do año, ya que bloquea <strong>Sintaxis</strong> y <strong>Paradigmas</strong>. Además, es necesaria para la integradora de 2do.</p>

      <h3>Álgebra y Geometría Analítica</h3>
      <p>La &quot;llave&quot; silenciosa. Muchos la descuidan por las materias de código, pero sin Álgebra aprobada no podés tocar <strong>Economía</strong> ni <strong>Análisis Numérico</strong> en 3ro. Esto es crítico porque ambas son requisitos para el Título Intermedio.</p>

      <h3>Arquitectura de Computadoras</h3>
      <p>Parece una materia aislada de hardware, pero traba <strong>Sistemas Operativos</strong>. Y es esta misma, la que es el portero de 3er año: sin ella, no podés cursar las Electivas de 3er nivel, dejando tu horario muy vacío.</p>

      <h2>2do nivel</h2>
      <p>Si pasaste 1ro, mi recomendación es que priorices:</p>
      <h3>Análisis Matemático II</h3>
      <p>A diferencia de lo que muchos creen, es un bloqueador mucho más potente que Física II. Te frena el acceso a <strong>Análisis Numérico</strong> y, más adelante, a materias de 4to como <strong>Simulación</strong>.</p>

      <aside className="lp-destacado">
        <strong>El camino al Título Intermedio</strong>
        <p>Para recibirte de Analista Universitario de Sistemas, no podés dejar de lado el bloque de 3er año:</p>
        <p><strong>Álgebra (1ro) → Análisis Numérico y Economía (3ro)</strong>.</p>
        <p>En mi caso personal, al no aprobar Álgebra, el título de analista se aleja automáticamente un año.</p>
      </aside>

      <h2>Tips de supervivencia</h2>
      <ul>
        <li><strong>Priorizá finales críticos:</strong> Rendí Álgebra y Algoritmos antes que Inglés o Sistemas y Procesos. Las materias bloqueadoras siempre van primero.</li>
        <li><strong>Usá el simulador:</strong> No esperes a que llegue el día de la inscripción. Usá nuestra herramienta dinámica para marcar qué tenés pensado rendir y fijate qué cuadraditos se ponen verdes.</li>
      </ul>

      <aside className="lp-colaborar">
        <div>
          <strong>¿Dudas con el plan?</strong>
          <p>Si encontrás algún error en las correlativas del Plan 2023, avisame para corregirlo en el motor.</p>
        </div>
        <div>
          <strong>Sumá tu experiencia</strong>
          <p>¿Te trabó alguna otra materia? Escribime para agregar tu caso a esta guía.</p>
        </div>
      </aside>
    </Articulo>
  );
}
