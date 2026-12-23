# Rutas y páginas para buscadores

Este documento explica cómo se organizan las direcciones de la [calculadora](https://guillermosoftwareengineer.github.io/calculadora2025/) y qué hay que actualizar al añadir una herramienta.

## Páginas

Además de la página principal hay cinco herramientas, cada una con su dirección, título, descripción, convención, fórmula y ejemplo. Todas usan el mismo componente de cálculo, y sus textos están en `src/app/calculadora/tool-pages.ts`.

| Página | Dirección |
| --- | --- |
| Principal | [/calculadora2025/](https://guillermosoftwareengineer.github.io/calculadora2025/) |
| Monofásica | [/calculadora2025/monofasico/](https://guillermosoftwareengineer.github.io/calculadora2025/monofasico/) |
| Potencia trifásica | [/calculadora2025/potencia-trifasica/](https://guillermosoftwareengineer.github.io/calculadora2025/potencia-trifasica/) |
| Factor de potencia | [/calculadora2025/factor-de-potencia/](https://guillermosoftwareengineer.github.io/calculadora2025/factor-de-potencia/) |
| Impedancia | [/calculadora2025/impedancia/](https://guillermosoftwareengineer.github.io/calculadora2025/impedancia/) |
| Análisis AC | [/calculadora2025/analisis-ac/](https://guillermosoftwareengineer.github.io/calculadora2025/analisis-ac/) |

## Prerenderizado

La compilación de producción genera un archivo HTML completo por cada ruta de `prerender-routes.txt`, para que los buscadores lean el contenido sin ejecutar la aplicación. `@angular/ssr` se usa solo en ese momento: no hay un servidor en ejecución.

`404.html` es una copia de la página principal. En una dirección desconocida, GitHub Pages responde con estado 404 y la aplicación muestra «Página no encontrada».

## Enlaces antiguos

Las primeras versiones usaban direcciones con `#`. `legacy-url.ts` las convierte a la ruta actual antes de que cargue la página, y los cálculos compartidos con cualquiera de los dos formatos se siguen abriendo.

## Al añadir una herramienta

| Archivo | Qué se actualiza |
| --- | --- |
| `tool-pages.ts` | Ruta, textos, fórmula y ejemplo de la herramienta |
| `prerender-routes.txt` | Ruta que se genera al compilar |
| `sitemap.xml` | Dirección pública para los buscadores |
| `legacy-url.ts` | Lista de rutas que reconoce al convertir enlaces antiguos |
