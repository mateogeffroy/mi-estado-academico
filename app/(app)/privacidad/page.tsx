import Link from 'next/link';
import { IconoAnterior } from '../../../src/components/ui/IconoCerrar';

export const metadata = {
  title: 'Política de Privacidad | Mi Estado Académico',
  description: 'Conocé cómo gestionamos y protegemos tus datos en Mi Estado Académico. No manipulamos datos sensibles y utilizamos servicios oficiales.',
};

export default function PrivacidadPage() {
  return (
    <main className="pantalla pantalla-angosta legal">
      
      <Link href="/" className="ui-link legal-volver"><IconoAnterior size={16} /> Volver</Link>

      <h1 className="logo">Política de <span>privacidad</span></h1>
      <p className="pantalla-sub">Última actualización: {new Date().toLocaleDateString('es-AR')}</p>

      <div className="legal-cuerpo">
        <section>
          <h2>1. Información que recopilamos</h2>
          <p>En <strong>Mi Estado Académico</strong> NO manipulamos ni almacenamos datos sensibles. Al registrarte (ya sea mediante correo electrónico o usando el servicio de autenticación de Google), lo único que guardamos de forma encriptada es tu dirección de email para poder asociarla a tu perfil de usuario, junto con el progreso académico (materias aprobadas, cursadas, notas) que vos mismo decidís ingresar en la plataforma.</p>
        </section>

        <section>
          <h2>2. Transparencia y Servicios de Terceros</h2>
          <p>La aplicación está construida integrando servicios públicos y seguros de terceros, como Supabase para la base de datos y la autenticación. Fomentamos la transparencia, por lo que tus datos están protegidos bajo los más estrictos estándares de seguridad y encriptación de la industria actual.</p>
        </section>

        <section>
          <h2>3. Uso de la información</h2>
          <p>Tus datos son utilizados exclusivamente para generar tu panel de control personalizado, calcular tus estadísticas y sincronizar tu información en la nube para que puedas acceder desde cualquier dispositivo. <strong>No vendemos, alquilamos ni compartimos tus datos personales con terceros.</strong></p>
        </section>

        <section>
          <h2>4. Cookies y Google AdSense</h2>
          <p>Este sitio web utiliza cookies propias para mantener tu sesión activa y cookies de terceros para mostrar anuncios publicitarios. Los proveedores de terceros, incluido <strong>Google</strong>, utilizan cookies para mostrar anuncios relevantes basándose en las visitas anteriores de un usuario a este sitio web o a otros sitios de Internet.</p>
          <p>El uso de cookies de publicidad permite a Google y a sus socios mostrar anuncios basados en tu navegación por nuestros sitios y otros sitios de Internet. Podés inhabilitar la publicidad personalizada visitando la <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cursando)' }}>Configuración de anuncios de Google</a> o visitando <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cursando)' }}>www.aboutads.info</a>.</p>
        </section>

        <section>
          <h2>5. Seguridad</h2>
          <p>Te recomendamos utilizar contraseñas fuertes o iniciar sesión a través del proveedor seguro de Google, ya que estas credenciales son la llave de acceso a tu perfil personal en nuestra plataforma.</p>
        </section>
      </div>
    </main>
  );
}