import LogoIcono from './LogoIcono';

// Pantalla única mientras se verifica la sesión y se traen los datos: la app
// se dibuja recién cuando tiene todo, en vez de mostrarse vacía y rellenarse.
// La entrada es con CSS y no con framer-motion: así aparece todo junto en el
// primer pintado, sin esperar a que cargue el JavaScript.
export default function PantallaCarga() {
  return (
    <div className="pantalla-carga" role="status" aria-label="Cargando tus datos">
      <div className="pantalla-carga-marca">
        <LogoIcono size={72} />
        <span className="logo shell-logo-texto pantalla-carga-titulo">
          <span>Mi Estado</span>
          <span className="shell-logo-acento">Académico</span>
        </span>
      </div>
      <div className="pantalla-carga-rueda" />
    </div>
  );
}
