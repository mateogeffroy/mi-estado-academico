import Articulo from '../Articulo';
import { metadataDe } from '../posts';

export const metadata = metadataDe('como-se-hizo');

export default function ComoSeHizo() {
  return (
    <Articulo slug="como-se-hizo">
      <p>Para gestionar el progreso de la carrera elegí usar en su momento plataformas genéricas como <i>Notion</i>. Al pasar los años y ver que la organización de correlativas se volvía un dolor de cabeza, siempre me comentaban lo útil que sería tener una solución automatizada. Aventurado, decidí transformar el clásico PDF estático del plan de estudios en una aplicación web interactiva, y así nació la primera versión de <strong>Plan de Estudios Dinámico</strong>.</p>
      <p>Si bien era una herramienta interesante, el feedback constante y el apoyo de la comunidad me impulsaron a evolucionar la idea hacia algo mucho más robusto: <strong>Mi Estado Académico</strong>. Una plataforma integral pensada no solo para marcar materias aprobadas, sino para organizar horarios, visualizar comisiones reales y proyectar la cursada de los estudiantes universitarios.</p>

      <h2>El origen: del HTML estático a React y Next.js</h2>
      <p>El proyecto comenzó como un prototipo sencillo desarrollado puramente con <strong>HTML, CSS y JavaScript Vanilla</strong>. El objetivo inicial era recrear el diseño del plan de estudios de forma clara y que, al presionar una materia, el algoritmo evaluara instantáneamente su estado y desbloqueara las correlativas.</p>
      <p>Sin embargo, a medida que la aplicación crecía, la interactividad necesaria para manejar estados globales, calcular promedios en tiempo real e incluir un sistema de rutas exigía un enfoque más moderno.</p>
      <p>La transición a <strong>React (utilizando el framework Next.js)</strong> fue el punto de inflexión definitivo. Este stack tecnológico me permitió descomponer la interfaz en componentes reutilizables, aprovechar el Server-Side Rendering (SSR) para un rendimiento óptimo y tipar todo el código de forma estricta utilizando <strong>TypeScript</strong>. Esto no solo facilitó el mantenimiento, sino que preparó el terreno para escalar la plataforma a nuevas carreras como las de la UNLP.</p>

      <h2>La ingeniería de datos: modelando la realidad universitaria</h2>
      <p>Uno de los mayores desafíos arquitectónicos fue modelar la compleja realidad académica de la facultad. Inicialmente, la información estaba dispersa, pero logré centralizar y normalizar todo en un archivo de configuración llamado <code>data.ts</code>.</p>
      <pre><code>{`// Estructura optimizada de materias mediante TypeScript
export interface Subject {
  id: string | number;
  name: string;
  level: number;
  correlCursada: (string | number)[];
  correlAprobada: (string | number)[];
  comisiones?: Comision[];
}`}</code></pre>
      <p>Esta práctica de hardcoding inicial permite definir de forma estática la estructura sin sobrecargar una base de datos con peticiones constantes e innecesarias. Al incluir no solo los nombres, sino identificadores únicos y requisitos lógicos, logramos que el motor del Contexto en React evalúe en milisegundos si un alumno está en condiciones de cursar una materia o no.</p>

      <h2>Persistencia y seguridad con Supabase</h2>
      <p>Para que el progreso del alumno no se evapore al cerrar el navegador, la primera versión dependía del <i>LocalStorage</i>. Era útil para pruebas, pero limitante. La verdadera magia ocurrió al integrar <strong>Supabase</strong>, el Backend as a Service (BaaS) de código abierto basado en PostgreSQL.</p>
      <p>Implementamos un sistema de autenticación seguro utilizando <i>Google OAuth</i>. Gracias a las políticas de seguridad de nivel de fila (Row Level Security o RLS) de Supabase, garantizamos que cada alumno solo pueda ver y modificar sus propios datos. Ahora, cada vez que marcás un final como &quot;Aprobado&quot;, el cambio se sincroniza en la nube al instante, permitiéndote acceder a tu estado académico tanto desde la PC de tu casa como desde tu celular viajando en el colectivo.</p>

      <h2>Un proyecto open source para la comunidad</h2>
      <p>A pesar de todo su crecimiento tecnológico, <strong>Mi Estado Académico</strong> mantiene su esencia: ser un espacio gratuito, colaborativo y sin fines de lucro para la comunidad estudiantil.</p>
      <ul>
        <li><strong>Open source:</strong> El código fuente es público. Sirve como herramienta de estudio para aquellos alumnos que estén dando sus primeros pasos en el desarrollo web.</li>
        <li><strong>Espacio estudiantil:</strong> Fue diseñado iterando sobre las necesidades y el feedback real de los estudiantes universitarios.</li>
        <li><strong>Evolución constante:</strong> Desde el motor de correlatividades hasta el gestor de &quot;Mi Cursada&quot;, el proyecto sigue vivo y recibiendo actualizaciones.</li>
      </ul>

      <aside className="lp-destacado">
        <strong>Los repositorios</strong>
        <p>Si te interesa revisar el código fuente o ver cómo evolucionó la arquitectura del proyecto, están en GitHub:</p>
        <p className="lp-enlaces">
          <a href="https://github.com/mateogeffroy/plan-estudios-dinamico" target="_blank" rel="noopener noreferrer">Versión legacy (HTML y JS)</a>
          <a href="https://github.com/mateogeffroy/mi-estado-academico" target="_blank" rel="noopener noreferrer">Versión actual (Next.js)</a>
        </p>
      </aside>

      <aside className="lp-colaborar">
        <div>
          <strong>¿Querés colaborar con código?</strong>
          <p>Si sos desarrollador y tenés ideas para mejorar el sistema de horarios o detectar bugs, podés clonar el repositorio y enviar un pull request. Toda ayuda suma.</p>
        </div>
        <div>
          <strong>¿Te interesa aportar al blog?</strong>
          <p>Buscamos artículos sobre tips de estudio, resúmenes de materias o guías técnicas. Podés enviar tu propuesta redactada al correo oficial del proyecto.</p>
        </div>
      </aside>
    </Articulo>
  );
}
