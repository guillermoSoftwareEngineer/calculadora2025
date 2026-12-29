# Calculadora de Sistemas Eléctricos

**[Abrir la calculadora](https://guillermosoftwareengineer.github.io/calculadora2025/)**

Aplicación web para resolver circuitos monofásicos, trifásicos y de corriente alterna. Muestra la fórmula que aplica, valida los datos antes de calcular y permite compartir cada resultado con un enlace. Está hecha con Angular 17 y TypeScript, y todo el cálculo ocurre en el navegador.

Autor: **Guillermo Vásquez, Ingeniero de Software**, con formación previa como Tecnólogo en Electrónica y Electricista Profesional. Su trabajo reciente está en el [portafolio](https://guillermosoftwareengineer.github.io/architect_portfolio_2026/).

## Demostración

![Demostración de la calculadora: un cálculo trifásico, una búsqueda por datos y una lámina con la lupa](.github/demo.gif)

El recorrido calcula la potencia de una carga trifásica de 440 V y 15 A, busca lo que se puede obtener con voltaje, corriente y factor de potencia, y abre una lámina de fórmulas con la lupa.

## El problema

La calculadora traslada más de 10 años de experiencia en energía regulada y UPS a una herramienta con cálculos verificables. En campo, muchos errores vienen de confundir tensión de línea con tensión de fase, resistencia con impedancia o potencia activa con aparente. Por eso cada módulo indica qué supone, qué unidades espera y qué fórmula usó.

La aplicación sirve para contrastar cálculos. No certifica una instalación, no simula una UPS y no sustituye las mediciones ni el criterio de un profesional.

## Módulos

Los cinco módulos reúnen 169 fórmulas. Los valores son eficaces, en régimen sinusoidal y con cargas pasivas.

| Módulo | Variables | Fórmulas | Qué supone |
| --- | --- | --- | --- |
| Sistemas monofásicos | 4 | 12 | Carga resistiva, cos φ = 1 |
| Sistemas trifásicos | 4 | 12 | Carga resistiva y equilibrada; V e I de línea, potencia total |
| Análisis AC monofásico | 11 | 64 | R y X son las partes de la impedancia; Z es su módulo |
| Análisis AC reactancia | 8 | 22 | Circuito RLC serie; X = XL − XC |
| Análisis AC trifásico | 11 | 59 | Carga equilibrada; V e I de línea, potencias totales; R, X y Z por fase en estrella |

En una carga en triángulo hay que pasar la impedancia a su estrella equivalente, con Z_Δ = 3·Z_Y. No se modelan desequilibrios, transitorios ni armónicos. X, Q, sen φ y tan φ son positivos en cargas inductivas y negativos en capacitivas.

Los factores √3 se calculan de forma exacta, sin redondear a 1,73. En trifásico resistivo se cumple `P = √3·V·I = V²/R = 3·I²·R`; con impedancia, `S = √3·V·I`, `P = S·cos φ` y `Q = S·sen φ`.

## Cómo se usa

Hay dos formas de calcular. En **Elegir ecuación** se avanza paso a paso: sistema, variable, ecuación y datos. En **Buscar por datos** se marcan los valores conocidos y aparecen todas las variables que se obtienen con una sola fórmula. Si dos fórmulas dan valores que no se explican con un error del 1 % en cada dato, la aplicación avisa cuáles chocan. No encadena cálculos, así que tampoco detecta contradicciones que solo aparecerían al encadenarlos.

Los números siguen el formato de Colombia, como 3.810,51. Cuando una fórmula termina en una raíz que pierde el signo, por ejemplo `Q = √(S² − P²)`, la aplicación pide el tipo de carga. Seis ejemplos rápidos cargan casos completos y piden confirmación antes de reemplazar datos ya escritos.

| Magnitud | Unidades disponibles |
| --- | --- |
| Potencia activa P | W, kW |
| Potencia aparente S | VA, kVA |
| Potencia reactiva Q | VAr, kVAr |
| Inductancia L | mH, H |
| Capacitancia C | µF, F |
| Voltaje, corriente, impedancias y frecuencia | V, A, Ω y Hz |

Se rechazan entradas no numéricas, divisiones por cero, raíces sin solución real e incompatibilidades como P mayor que S o un cos φ que no corresponde al sen φ. La validación no comprueba todas las relaciones posibles de un circuito.

## Láminas de fórmulas

La calculadora incluye dos láminas de referencia. Se abren a pantalla completa, donde se pueden ampliar, arrastrar y recorrer con una lupa.

La primera resume corriente continua, monofásica y trifásica, con el triángulo de potencias, la reactancia y la impedancia.

![Lámina 1: fórmulas de corriente continua, alterna monofásica y alterna trifásica](src/assets/laminas/formulas-electricas-1.svg)

La segunda reúne 53 fórmulas trifásicas con impedancia y las condiciones en que valen.

![Lámina 2: 53 fórmulas trifásicas con impedancia](src/assets/laminas/formulas-electricas-2.svg)

## Compartir un cálculo

El resultado se puede copiar como texto, con la fórmula, los datos y la convención, o compartir como enlace. El enlace contiene los datos escritos y el resultado se vuelve a calcular al abrirlo; la aplicación no guarda historial. Los enlaces creados con versiones anteriores siguen funcionando.

## Validación

La suite tiene **912 pruebas**, ejecutadas con Karma y Jasmine en Chrome sin interfaz.

| Área | Pruebas | Qué comprueban |
| --- | --- | --- |
| Ecuaciones | 588 | Casos conocidos, rutas alternativas de cálculo y ejemplos publicados |
| Coherencia física | 213 | Cada fórmula, en cálculo y en texto, frente a circuitos resueltos con la ley de Ohm |
| Interfaz de la calculadora | 54 | Flujo de uso, unidades, tipo de carga, ejemplos y accesibilidad |
| Buscar por datos | 20 | Combinaciones de hasta cuatro datos en los cinco módulos y detección de choques |
| Validaciones | 16 | Datos imposibles o contradictorios y sus mensajes |
| Enlaces compartidos | 10 | Ida y vuelta, enlaces manipulados y 87 enlaces de la versión anterior |
| Visor de láminas | 7 | Ampliación, lupa, teclado y pantalla táctil |
| Formato numérico | 4 | Lectura y escritura con formato de Colombia |

Parte de las pruebas compara los resultados con ejemplos resueltos en publicaciones ajenas al proyecto.

| Fuente | Qué se contrasta |
| --- | --- |
| Tony R. Kuphaldt, *Lessons in Electric Circuits*, vol. II, [capítulo 11](https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_11.html) | Potencias, impedancia y factor de potencia en monofásico |
| James M. Fiore, *AC Electrical Circuit Analysis*, [ejemplo 9.4.1](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/09%3A_Polyphase_Power/9.4%3A_Power_Factor_Correction) | Fórmulas trifásicas con impedancia |
| OpenStax, *College Physics 2e*, ejemplos [23.10 y 23.11](https://openstax.org/books/college-physics-2e/pages/23-11-reactance-inductive-and-capacitive), y [23.12 y 23.14](https://openstax.org/books/college-physics-2e/pages/23-12-rlc-series-ac-circuits) | Reactancia, impedancia y signo capacitivo en circuitos RLC |

El detalle de la última revisión está en el [registro de validación](https://guillermosoftwareengineer.github.io/calculadora2025/assets/build-log.html).

## Cómo está construida

Las fórmulas son funciones de TypeScript independientes de Angular, y el componente se ocupa de los datos y la presentación. El mismo texto de cada fórmula sirve para dibujarla, copiarla, compartirla y leerla con un lector de pantalla. "Buscar por datos" y el visor de láminas se descargan solo cuando se abren. Las tipografías están incluidas en el proyecto.

| Uso | Herramienta |
| --- | --- |
| Interfaz | Angular 17 y TypeScript |
| Formularios | FormsModule con ngModel |
| Fórmulas | KaTeX |
| Páginas para buscadores | Prerenderizado con @angular/ssr |
| Pruebas | Jasmine y Karma |
| Publicación | GitHub Actions y GitHub Pages |

| Archivo o carpeta | Contenido |
| --- | --- |
| `src/app/calculadora/` | Componentes, fórmulas, validaciones y pruebas |
| `src/fonts/` | Tipografías del sitio |
| `src/assets/laminas/` | Láminas en SVG |
| `scripts/` | Preparación de la publicación |
| `docs/` | Compilación de producción |
| [RUTAS.md](RUTAS.md) | Direcciones del sitio y pasos para añadir una herramienta |

## Desarrollo y publicación

El proyecto se compila y se prueba con Node.js 26, la misma versión que usa GitHub Actions. Las pruebas necesitan Chrome o Chromium.

| Comando | Qué hace |
| --- | --- |
| `npm ci` | Instala las dependencias |
| `npm start` | Abre el entorno de desarrollo |
| `npm run test:ci` | Ejecuta todas las pruebas |
| `npm run build:pages` | Genera la versión de producción en `docs/` |

Cada cambio en `main` se publica en GitHub Pages solo si pasan las pruebas y la compilación, según el flujo de [pages.yml](.github/workflows/pages.yml).

## Próximos pasos

Está previsto completar las combinaciones de la rueda de fórmulas trifásicas que aún no están en la calculadora, y se estudia que "Buscar por datos" pueda encadenar cálculos mostrando cada paso.

## Licencia

El código se distribuye con licencia [MIT](LICENSE), Copyright © 2026 Guillermo Vásquez. Al reutilizarlo hay que conservar el aviso de autoría y el texto de la licencia. Se agradece un enlace al proyecto original, aunque la licencia no lo exige. Las tipografías Inter, Space Grotesk y Fira Code se distribuyen con [licencia SIL Open Font License 1.1](src/assets/licencias-tipografias.txt).
