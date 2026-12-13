# Rutas y prerenderizado

## Cómo funciona

- Rutas normales del navegador con `provideRouter(routes)`, sin `#`: la página principal y `/monofasico/`, `/potencia-trifasica/`, `/factor-de-potencia/`, `/impedancia/` y `/analisis-ac/` bajo `/calculadora2025/`.
- `@angular/ssr` se usa solo al compilar: el build de producción genera un `index.html` por cada ruta de `prerender-routes.txt`. No hay servidor en ejecución.
- Cada herramienta tiene título, descripción, canonical, convención, fórmula y ejemplo propios, definidos en `tool-pages.ts`, y reutiliza el mismo componente de cálculo.
- `404.html` es una copia de la página principal. GitHub Pages responde con estado 404 en direcciones desconocidas, y la aplicación muestra «Página no encontrada».

## Enlaces antiguos

`legacy-url.ts` convierte `#/` y `#/?calc=1&...` a la ruta actual antes de iniciar el router. La restauración de cálculos compartidos admite ambos formatos.

## Al añadir una herramienta

Actualizar `tool-pages.ts`, `prerender-routes.txt`, `sitemap.xml` y la lista de rutas de `legacy-url.ts`.

## Fuera de este repositorio

El `robots.txt` de la raíz del dominio y el portafolio. El material para integrar la tarjeta está en `portfolio/`.
