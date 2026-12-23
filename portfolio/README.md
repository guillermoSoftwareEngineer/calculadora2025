# Tarjeta para el portafolio

`CalculadoraCard.tsx` es un componente presentacional React/Next.js listo para adaptar al sistema visual del portafolio. No añade dependencias ni requiere un componente cliente.

1. Copiar `CalculadoraCard.tsx` al directorio de componentes del portafolio.
2. Copiar `images/` a `public/projects/calculadora/`.
3. Importar y renderizar `<CalculadoraCard />` dentro de la sección de proyectos.
4. Aplicar las clases del portafolio a la tarjeta y sus enlaces. Si el sitio usa un `basePath`, anteponerlo a la ruta de la imagen.

La imagen es una captura del build local, no una maqueta. Las capturas nuevas se generan con `npm run build:pages` y `node scripts/capture-portfolio.mjs` (Node 22+, Chrome; `CHROME_BIN` permite elegir otro ejecutable). Quedan en `notas/capturas/`, que git ignora: copia a `images/` solo la que vayas a usar.

La tarjeta utiliza una captura estática. Guillermo grabará y añadirá su propio video más adelante.

El texto usa **Contexto → Enfoque → Resultado**, más un roadmap. El tercer botón lleva a `assets/build-log.html`, un registro local fechado de validación, no a una ejecución de CI inventada. El archivo estará disponible en producción cuando se despliegue este build.

La pila menciona Angular Forms porque el proyecto usa `ngModel`. Reactive Forms figura como evolución, no como capacidad ya implementada.

El portafolio es otro repositorio: este componente y las capturas no modifican por sí solos su tarjeta publicada.
