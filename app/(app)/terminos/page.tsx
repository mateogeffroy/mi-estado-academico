import Link from 'next/link';
import { IconoAnterior } from '../../../src/components/ui/IconoCerrar';

export const metadata = {
  title: 'Términos y Condiciones | Mi Estado Académico',
  description: 'Términos de uso de Mi Estado Académico, una herramienta no oficial para estudiantes universitarios (UTN, UNLP y más).',
};

export default function TerminosPage() {
  return (
    <main className="pantalla pantalla-angosta legal">
      
      <Link href="/" className="ui-link legal-volver"><IconoAnterior size={16} /> Volver</Link>

      <h1 className="logo">Términos y <span>condiciones</span></h1>
      
      <div className="legal-cuerpo">
        <section>
          <h2>1. Naturaleza del Proyecto</h2>
          <p><strong>Mi Estado Académico</strong> es una aplicación web completamente independiente. Se trata de un proyecto personal desarrollado para facilitar el seguimiento estudiantil, utilizando como base los planes de estudio públicos de diversas facultades y universidades (como la Universidad Tecnológica Nacional y la Universidad Nacional de La Plata). <strong>Esta plataforma NO es oficial y no tiene ningún tipo de vínculo institucional, administrativo ni legal con dichas universidades o sus respectivas facultades.</strong></p>
        </section>

        <section>
          <h2>2. Responsabilidad del Usuario</h2>
          <p>La información reflejada en esta plataforma depende enteramente de la carga manual realizada por el usuario. El creador de esta plataforma no se hace responsable por discrepancias, errores de cálculo, correlatividades desactualizadas o fechas incorrectas. El usuario comprende y acepta que <strong>el único medio oficial, vinculante y válido para consultar su estado académico es el sistema de gestión académica oficial (ej. SYSACAD, SIU Guaraní) proporcionado por su respectiva facultad</strong>.</p>
        </section>

        <section>
          <h2>3. Disponibilidad del Servicio</h2>
          <p>El servicio se ofrece de forma gratuita y "tal cual es", apoyándose en servicios de infraestructura en la nube. Nos reservamos el derecho de modificar, suspender o discontinuar la plataforma (o cualquier funcionalidad de la misma) en cualquier momento. No se garantizan tiempos de actividad ininterrumpidos ni se asume responsabilidad técnica por la pérdida temporal o permanente de los datos cargados.</p>
        </section>

        <section>
          <h2>4. Cuentas de Usuario y Abuso</h2>
          <p>Nos reservamos el derecho absoluto de suspender, bloquear o eliminar el acceso a aquellas cuentas que realicen un uso abusivo del sistema (como envío de spam, intentos de vulneración de la seguridad, uso de bots, scripts automatizados o sobrecarga intencional de nuestras bases de datos).</p>
        </section>

      </div>
    </main>
  );
}