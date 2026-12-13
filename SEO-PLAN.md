# SEO: decisión pendiente sobre rutas y prerenderizado

## Estado verificado

Angular 17.3, builder `application`, una ruta vacía y `provideRouter(routes, withHashLocation())`. No se ha instalado `@angular/ssr` ni configurado prerenderizado. Factor de potencia, potencia trifásica e impedancia sí existen en los catálogos TypeScript.

El hash no impide por sí solo indexar la página principal. El problema es que los fragmentos no sirven como páginas independientes para el rastreo: [documentación de Google](https://developers.google.com/crawling/docs/faceted-navigation).

## Propuesta para confirmar antes de implementar

1. Mantener `/calculadora2025/` como entrada principal y añadir rutas history `/factor-de-potencia/`, `/potencia-trifasica/` e `/impedancia/` bajo ese prefijo.
2. Dar a cada herramienta título, descripción, convención, fórmula y ejemplo resuelto propios, sin duplicar la lógica de cálculo.
3. Añadir prerenderizado compatible con Angular 17 y generar un `index.html` real por ruta. No copiar APIs actuales de `RenderMode` sin comprobar su compatibilidad con esta versión.
4. Conservar un adaptador para enlaces antiguos `#/` y `#/?calc=1&...`, trasladando sus parámetros antes de iniciar el router. Probarlos como regresión.
5. Mantener `404.html` como fallback, no como única estrategia SEO. GitHub Pages puede responder con estado 404 aunque la SPA se abra; los HTML por ruta evitan depender de ese fallback para las páginas públicas.
6. Ampliar canonical, metadatos y sitemap únicamente con las rutas realmente generadas. Comprobar recarga directa, enlaces, cálculos compartidos y códigos HTTP.

Referencia de compilación: [Angular, sistema de build desde v17](https://angular.dev/tools/cli/build-system-migration).

## Enlaces que hay que preservar

- Demo actual: `https://guillermosoftwareengineer.github.io/calculadora2025/#/`.
- Enlaces de la tarjeta del portafolio y del README que apuntan a esa demo.
- Nuevos cálculos compartidos con parámetros tras `#/?`.

Sin un adaptador, al quitar `withHashLocation()` los parámetros tras el fragmento no se restaurarían automáticamente. La migración se mantiene pendiente de autorización explícita.

## Fuera de alcance actual

Modificar el portafolio, sus tarjetas, copy u Open Graph, y el `robots.txt` de la raíz del dominio. El material para su integración posterior se conserva en `portfolio/`.
