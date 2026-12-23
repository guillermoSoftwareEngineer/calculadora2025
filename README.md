# Calculadora eléctrica v1.0

**Angular 17 · TypeScript · Angular Forms (ngModel) · KaTeX · prerenderizado con @angular/ssr · Jasmine/Karma · GitHub Pages**

Autor: **Guillermo Vásquez — Ingeniero de Software**, con formación previa como Tecnólogo en Electrónica y Electricista Profesional. [Ver portafolio](https://guillermosoftwareengineer.github.io/architect_portfolio_2026/).

[Calculadora en vivo](https://guillermosoftwareengineer.github.io/calculadora2025/) · [Repositorio](https://github.com/guillermoSoftwareEngineer/calculadora2025)

![Cálculo trifásico resistivo de 220 V y 10 A: 3.810,51 W](portfolio/images/calculadora-resultado.png)

## Desafío

Traducir más de 10 años de experiencia en energía regulada y UPS a una herramienta de software con cálculos verificables. Como tecnólogo en electrónica y electricista, Guillermo Vásquez conecta el criterio de campo con la implementación: distinguir tensión de línea y de fase, resistencia e impedancia, y potencia activa y aparente antes de calcular.

El objetivo es reducir errores de interpretación y unidades al contrastar cálculos. No se afirma una reducción medida de errores en instalaciones ni una validación mediante equipos de laboratorio.

## Enfoque

- Cinco módulos: Sistemas monofásicos y Sistemas trifásicos (carga resistiva), Análisis AC monofásico, Análisis AC reactancia (RLC serie) y Análisis AC trifásico.
- Funciones TypeScript independientes de Angular en `equations.ts`, `ac-monofasico.ts`, `ac-reactancia.ts` y `ac-general.ts`; el componente gestiona entradas, validación y presentación.
- Formularios con `FormsModule` y `ngModel`. Esta versión **no utiliza Reactive Forms**; el README anterior lo indicaba incorrectamente.
- Flujo guiado de cuatro pasos, uno visible a la vez, con un ejemplo precargado de 220 V y 10 A.
- Dos formas de calcular: «Elegir ecuación», paso a paso, y «Buscar por datos», donde se marcan los datos conocidos y aparecen todas las variables que salen con una sola fórmula, sin encadenar cálculos. Si dos fórmulas dan valores que no se explican con un error del 1 % en cada dato, avisa cuáles chocan. No detecta contradicciones que exijan encadenar fórmulas.
- «Buscar por datos» (`buscar-datos.component.ts`, `busqueda.ts`) se descarga solo al abrirlo.
- Selector de unidad para P, S, Q, L y C, y selector de tipo de carga (inductiva o capacitiva) cuando la fórmula no conserva el signo.
- Fórmulas dibujadas con KaTeX a partir del mismo texto del catálogo (`formula.ts`), que se conserva para copiar, compartir y lectores de pantalla.
- Números con formato de Colombia (3.810,51) en resultados, equivalencias, copia y entradas (`numero-co.ts`).
- Pruebas Jasmine en Karma/ChromeHeadless: coherencia física, casos conocidos, rutas alternativas de cálculo, cargas inductivas y capacitivas, unidades y flujo de usuario.
- Workflow de GitHub Actions que exige pruebas y compilación antes de publicar en Pages.

Todo el cálculo ocurre en el navegador. No hay backend, API propia, cuentas ni persistencia del historial.

## Resultado

Una aplicación con ejemplos ejecutables, fórmulas visibles y conversiones SI, acompañada de pruebas reproducibles. La revisión v1.0 corrige las relaciones trifásicas, reemplaza expresiones inconsistentes o duplicadas de AC General por un catálogo verificable, distingue W de kW y conserva el signo de la potencia reactiva capacitiva.

La evidencia es la suite de pruebas y el build; no equivale a certificar una instalación, simular una UPS o medir telemetría. El ejemplo trifásico rápido representa una carga resistiva, no un motor con factor de potencia desconocido.

Validación local del 23 de diciembre de 2026: **905 pruebas aprobadas** en Karma con ChromeHeadless, build de producción correcto y revisión visual en 1341 × 592 y 390 × 844. Los 87 enlaces de cálculo de la versión anterior, uno por fórmula, se abrieron en la compilación final y dieron el mismo resultado. Detalle en el [registro de validación](src/assets/build-log.html).

## Convenciones eléctricas

Valores RMS en régimen sinusoidal y cargas pasivas. En triángulo hay que pasar R, X y Z a su estrella equivalente (Z_Δ = 3·Z_Y). No se modelan desequilibrios, transitorios ni armónicos de UPS.

| Módulo | Convención |
| --- | --- |
| Monofásico | Carga resistiva, cos φ = 1; P = VI = I²R = V²/R. |
| Trifásico | Estrella equilibrada resistiva; V de línea, I de línea (= I de fase), R por fase y P total. |
| AC monofásico | Circuito monofásico equivalente; V e I eficaces; R y X son las partes de la impedancia y Z, su módulo. P = VI cos φ = I²R. X y Q inductivos positivos y capacitivos negativos. |
| AC reactancia | RLC serie: ω = 2πf, XL = ωL, XC = 1/(ωC), X = XL − XC (positiva si domina la bobina, negativa si domina el condensador); también despeja f, L y C, y entrega el módulo de Z. |
| AC trifásico | Estrella equilibrada; V de línea, I de línea, R/X/Z por fase, potencias totales. X y Q inductivos positivos y capacitivos negativos. |

En estrella resistiva: `I = V/(√3 R)`, `P = √3 VI = V²/R = 3I²R`, `R = V/(√3 I) = P/(3I²)` y `V = √(PR)`.

En AC trifásico: `S = √3 VI`, `P = S cos φ = 3I²R`, `Q = S sen φ = 3I²X`, `S = V²/Z`, `Z = V/(√3 I) = √(R² + X²)`. El módulo reúne las 53 fórmulas de la [lámina 2](src/assets/laminas/formulas-electricas-2.svg), con √3 exacto y la condición en que vale cada una.

En `Q = √(S² − P²)`, `X = √(Z² − R²)`, `sen φ = √(1 − cos²φ)` y `tan φ = √(S² − P²)/P` la raíz pierde el signo: la aplicación pide el tipo de carga, inductiva (+) por defecto o capacitiva (−). En AC monofásico, el módulo ofrece las mismas 53 relaciones sin los factores √3 y 3: `S = VI = I²Z = V²/Z`, `Q = VI sen φ = I²X`, `Z = V/I`. Allí `R = |Z| cos φ`, por lo que `P = (V cos φ)²/R` sí es válida cuando R > 0. Con |Z| en el denominador corresponde `P = V² cos φ/|Z|`.

Referencia de potencias: [Electrical Installation Guide de Schneider Electric](https://www.electrical-installation.org/enwiki/Definition_of_reactive_power). Las relaciones resistivas se derivan aplicando la ley de Ohm por fase.

### Prueba automática de coherencia física

`coherencia-fisica.spec.ts` resuelve tres circuitos por módulo con la ley de Ohm, sin usar el catálogo, y comprueba en cada ecuación que el cálculo y el texto mostrado den el valor del circuito. También falla si una ecuación usa su propia variable objetivo o repite otra de la misma variable.

### Unidades y límites

V en voltios, I en amperios, R/X/Z en ohmios, f en Hz, L en henrios y C en faradios. `P`, `S` y `Q` tienen un selector de unidad (W/kW, VA/kVA, VAr/kVAr) en los datos y en el resultado; `L` y `C`, también (mH/H y µF/F). Las ecuaciones calculan siempre en W, VA, VAr, H y F; la conversión se hace al leer los datos y al mostrar el resultado. Las equivalencias de potencia no incluyen submúltiplos como mW; las de voltaje, corriente y resistencia, sí.

cos φ admite 0 a 1 y sen φ, −1 a 1; tan φ, X y Q admiten signo. Se rechazan entradas no finitas, divisiones por cero, raíces no reales y ciertas incompatibilidades como P > S o cos φ y sen φ de ángulos distintos (con un margen del 2 % por redondeo). La validación no comprueba todas las relaciones posibles de un circuito. Algunas rutas no son aplicables en extremos como cos φ = 0; otras, como P = VI cos φ, sí permiten calcularlos.

### Casos reproducibles

| Caso | Entradas | Resultado |
| --- | --- | --- |
| Monofásico resistivo | V = 120 V, R = 10 Ω | I = 12 A; P = 1440 W |
| Estrella resistiva | V = 100√3 V, R = 10 Ω/fase | I = 10 A; P = 3000 W |
| AC monofásico | V = 100 V, R = 8 Ω, X = ±6 Ω | Z = 10 Ω; I = 10 A; P = 800 W; Q = ±600 VAr; S = 1000 VA |
| AC estrella | V = 100√3 V, R = 8 Ω/fase, X = ±6 Ω/fase | I = 10 A; P = 2400 W; Q = ±1800 VAr; S = 3000 VA |
| RLC serie | R = 3 Ω, XL = 9 Ω, XC = 5 Ω | módulo Z = 5 Ω |

### Fuentes externas

Las pruebas comparan resultados con ejemplos resueltos de tres publicaciones ajenas al proyecto:

| Fuente | Qué se contrasta |
| --- | --- |
| Tony R. Kuphaldt, *Lessons in Electric Circuits*, vol. II (AC), [capítulo 11](https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_11.html) | P, S, Q, Z y factor de potencia en monofásico; kilounidades; «Buscar por datos» |
| James M. Fiore, *AC Electrical Circuit Analysis*, [sección 9.4](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/09%3A_Polyphase_Power/9.4%3A_Power_Factor_Correction) | Fórmulas trifásicas con impedancia |
| OpenStax, *College Physics 2e*, secciones [23.11](https://openstax.org/books/college-physics-2e/pages/23-11-reactance-inductive-and-capacitive) y [23.12](https://openstax.org/books/college-physics-2e/pages/23-12-rlc-series-ac-circuits) | Reactancia, impedancia y signo capacitivo en RLC serie; validaciones |

## Ejecutar y validar

```bash
npm ci
npm start
npm run test:ci
npm run build:pages
```

Desarrollo en `http://localhost:4200/`. Las pruebas necesitan Chrome/Chromium; definir `CHROME_BIN` si no se detecta. El build usa `/calculadora2025/` y prepara `docs/index.html`, recursos, `.nojekyll` y `404.html`.

## Publicación

[pages.yml](.github/workflows/pages.yml) valida los pull requests. Al subir cambios a `main`, o ejecutarlo manualmente en `main`, publica después de pasar Karma y el build. Configurar **Settings → Pages → Source → GitHub Actions**. El workflow local debe subirse al repositorio para activarse.

Alternativa: `npm run deploy:pages` ejecuta pruebas y build antes de publicar en `gh-pages`; en ese modo Pages debe servir `gh-pages` desde `/ (root)`. Elegir un solo mecanismo. [Documentación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Roadmap

- Historial local y exportación de cálculos.
- Migración a Reactive Forms para centralizar validadores y estado.
- API de cálculo con contratos y validación compartida.
- Delta y cargas desequilibradas como modelos explícitos con nuevas pruebas.
- Actualización de Angular y dependencias con verificación de compatibilidad.

## Portafolio

Material de integración: [portfolio/](portfolio/). Título de tarjeta: **Energía regulada · Calculadora eléctrica**, estado **v1.0**, pila real, captura, enlace a la aplicación y repositorio. Guillermo preparará el video posteriormente.

Temas de GitHub: `angular`, `typescript`, `electrical-engineering`, `calculator`. Son metadatos del repositorio; escribirlos aquí no los aplica automáticamente.

Se pueden sincronizar conservando los existentes con `node scripts/github-topics.mjs`, usando `GH_TOKEN` o la autenticación de Git configurada en Windows.

## Copiar y compartir cálculos

El panel de resultado muestra la fórmula aplicada, las unidades y lo que supone el módulo. **Copiar resultado** incluye fórmula, entradas, resultado y convención; **Copiar enlace del cálculo** genera una URL reproducible. Si el navegador bloquea el portapapeles, se muestra un enlace seleccionable.

El formato es `?calc=1&s=general&target=P&eq=...&d=2&v=220&i=15&fp=0.9&u=kW`. `u` es la unidad del resultado; en los datos, el nombre indica la unidad (`w` o `kw`, `va` o `kva`, `var` o `kvar`, `l` en H o `mh`, `c` en F o `uf`). `carga=capacitiva` acompaña a las ecuaciones que piden el tipo de carga. «Buscar por datos» usa `?buscar=1&s=ac&d=2&v=120&i=1.41`, con los mismos nombres de datos. El botón genera la ecuación codificada completa; no basta con enviar solamente V e I porque pueden corresponder a modelos distintos. La aplicación usa rutas normales del navegador, sin `#`; los enlaces antiguos con `#/` y `#/?calc=1&...` se siguen aceptando y se convierten al abrirlos. También los creados cuando las potencias se llamaban W, VA y VAR, que conservan la unidad con la que se compartieron. Los parámetros incluyen el modelo, la fórmula, la precisión y los datos; el resultado se recalcula al abrirlos. No se almacena un historial. Al compartir el enlace también se comparten sus entradas.

Editar una entrada oculta el resultado anterior hasta recalcular. Los campos aceptan `3.810,51`, `3810,51` y el punto decimal cuando no puede separar miles (`0.9`); `13.200` se lee como 13200 y la pantalla lo indica. Llevan unidad, etiqueta e `inputmode`, y los mensajes de copia usan una región `role="status"`. Hay foco visible, acceso directo al formulario y respeto por movimiento reducido.

## Rutas y SEO

El build de producción genera un HTML por cada ruta de `prerender-routes.txt`: la página principal, `/monofasico/`, `/potencia-trifasica/`, `/factor-de-potencia/`, `/impedancia/` y `/analisis-ac/`. Cada herramienta tiene título, descripción, canonical, convención, fórmula y ejemplo propios. Open Graph, Twitter Card y JSON-LD `SoftwareApplication` usan URLs de GitHub Pages.

`robots.txt` se distribuye con el proyecto, pero los buscadores consultan el archivo en la raíz del **dominio**, no en `/calculadora2025/robots.txt`. Para que sus directivas tengan efecto habría que integrarlas en `https://guillermosoftwareengineer.github.io/robots.txt`, fuera de este repositorio. El sitemap se puede enviar directamente a Search Console.

Decisiones sobre rutas y prerenderizado: [SEO-PLAN.md](SEO-PLAN.md).

## Licencia y atribución

[MIT](LICENSE), Copyright © 2026 **Guillermo Vásquez**. Al copiar, replicar o distribuir el software o partes sustanciales, conserva este aviso de autoría y el texto de la licencia. Se solicita además incluir un crédito visible y un enlace al proyecto original en las réplicas; esta petición no añade restricciones al texto estándar MIT.

Crédito sugerido: «Basado en la Calculadora eléctrica de Guillermo Vásquez, Ingeniero de Software».
