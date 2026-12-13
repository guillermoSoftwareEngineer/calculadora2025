/** Componente presentacional para React/Next.js. Copiar imágenes a public/projects/calculadora/. */
export default function CalculadoraCard() {
  return (
    <article aria-labelledby="calculadora-title" className="project-card">
      <header>
        <p>Energía regulada · v1.0 EN PRODUCCIÓN</p>
        <h3 id="calculadora-title">Calculadora eléctrica: del campo al software</h3>
        <p>Angular · TypeScript · Angular Forms · Jasmine/Karma · GitHub Pages</p>
      </header>
      <img
        src="/projects/calculadora/calculadora-resultado.png"
        alt="Calculadora eléctrica con fórmula, resultado y controles para copiar y compartir el cálculo."
        loading="lazy"
        width={1440}
        height={1000}
        style={{ width: '100%', height: 'auto' }}
      />
      <dl>
        <dt>Contexto</dt>
        <dd>Contrastar cálculos monofásicos, trifásicos y AC sin software especializado. Guillermo Vásquez, Ingeniero de Sistemas Aplicados, aporta experiencia previa en electrónica, electricidad y energía regulada.</dd>
        <dt>Enfoque</dt>
        <dd>Separación entre lógica y presentación, convenciones eléctricas explícitas, pruebas con valores conocidos y despliegue condicionado a validación.</dd>
        <dt>Resultado</dt>
        <dd>Cinco módulos de cálculo monofásico, trifásico y AC con conversiones SI. Ejecución en el navegador, sin backend ni persistencia.</dd>
        <dt>Roadmap</dt>
        <dd>Historial local, Reactive Forms y una API de cálculo reutilizable.</dd>
      </dl>
      <p>Angular aquí y Next.js/React en el portafolio: experiencia entre frameworks aplicada al dominio eléctrico.</p>
      <nav aria-label="Enlaces de la calculadora">
        <a href="https://guillermosoftwareengineer.github.io/calculadora2025/#/">Probar calculadora</a>
        {' · '}
        <a href="https://github.com/guillermoSoftwareEngineer/calculadora2025">Ver código y pruebas</a>
        {' · '}
        <a href="https://guillermosoftwareengineer.github.io/calculadora2025/assets/build-log.html">Registro de validación</a>
      </nav>
    </article>
  );
}
