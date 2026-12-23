import { Equation, EquationCatalog, TipoCarga, aplicarCarga, formulaAplicada, formulaDeLista, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { Component, AfterViewInit, OnInit, HostListener, inject, DestroyRef } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TOOL_PAGES, SITE_URL, ToolPage } from './tool-pages';
import { decodeCalculation, decodeSearch, encodeCalculation, encodeSearch, systems } from './share-state';
import { BusquedaPorDatos, MARGEN_DATO, magnitudesDe, pideCarga } from './busqueda';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { calcularValidado, validarDatos } from './validaciones';
import { aUnidadBase, eligeUnidad, esPotencia, etiquetaMenu, factorDe, mayusculas, nombreDe, unidadDe, unidadesDe, unidadesIniciales } from './variables';
import { SelectorOpcionComponent } from './selector-opcion.component';
import { FormulaComponent } from './formula.component';
import { NumeroCoDirective, formatearDato, formatearNumero } from './numero-co';

/* Interfaces y tipados de Typescript */



interface Conversions {
  f: string;  // femto
  p: string;  // pico
  n: string;  // nano
  u: string;  // micro (µ)
  m: string;  // mili
  base: string;
  k: string;  // kilo
  M: string;  // mega
  G: string;  // giga
  T: string;  // tera
}

/* Configuracion de componente */

@Component({
  selector: 'app-calculadora',
  standalone: true,
  imports: [CommonModule, FormsModule, NumeroCoDirective, FormulaComponent, SelectorOpcionComponent, RouterLink, RouterLinkActive],
  templateUrl: './calculadora.component.html',
  styleUrls: ['./calculadora.component.css']
})
export class CalculadoraComponent implements AfterViewInit, OnInit {

  /* Estado de la barra de navegación idéntico al portafolio */
  isOpen: boolean = false;
  isScrolled: boolean = false;
  errorMensaje: string | null = null;
  /** Variables que causan el error: sus campos se marcan en el formulario. */
  variablesConError: string[] = [];
  mensajeAccion = '';
  enlaceCompartido = '';
  errorEnlace = '';
  readonly toolPages = TOOL_PAGES;
  tool: ToolPage | null = null;
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly titleService = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.tool = this.route?.snapshot.data['tool'] ?? null;
    this.actualizarMetadatos();
    if (this.tool) {
      this.opcionSeleccionada = this.tool.system;
      this.subopcionSeleccionada = this.tool.target;
      this.selectedEquation = this.getSubsubopciones()[this.tool.equationIndex];
      this.formulario = { ...this.tool.inputs };
      this.paso = 4;
      this.calcular();
    } else {
      this.precargarEjemplo();
    }
    if (this.route) {
      this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
        const query = new URLSearchParams();
        params.keys.forEach(key => params.getAll(key).forEach(value => query.append(key, value)));
        if (query.has('calc') || query.has('buscar')) this.restaurarEnlace(SITE_URL + '?' + query.toString());
      });
    } else if (typeof window !== 'undefined') this.restaurarEnlace(window.location.href);
  }

  private actualizarMetadatos(): void {
    const name = this.tool?.title ?? 'Calculadora eléctrica';
    const description = this.tool?.description ?? 'Calculadora monofásica, trifásica y AC: potencia, corriente, voltaje, resistencia, factor de potencia, impedancia y reactancia.';
    const url = SITE_URL + (this.tool ? this.tool.path + '/' : '');
    this.titleService.setTitle(`${name} · Guillermo Vásquez · Ingeniero de Software`);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: name + ' · Guillermo Vásquez' });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ name: 'twitter:title', content: name + ' · Guillermo Vásquez' });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    let canonical = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = this.document.createElement('link'); canonical.rel = 'canonical'; this.document.head.appendChild(canonical); }
    canonical.href = url;
    const schema = this.document.querySelector('script[type="application/ld+json"]');
    if (schema) {
      const data = JSON.parse(schema.textContent || '{}');
      schema.textContent = JSON.stringify({ ...data, name, description, url });
    }
  }

  @HostListener('window:hashchange')
  alCambiarEnlace(): void {
    this.restaurarEnlace(window.location.href);
  }

  restaurarEnlace(address: string): void {
    this.errorEnlace = '';
    try {
      const busqueda = decodeSearch(address);
      if (busqueda) { this.restaurarBusqueda(busqueda); return; }
      const state = decodeCalculation(address);
      if (!state) return;
      this.modo = 'ecuacion';
      this.opcionSeleccionada = state.system;
      this.subopcionSeleccionada = state.target;
      this.selectedEquation = state.equation;
      this.formulario = state.inputs;
      this.unidades = { ...this.unidades, ...state.unidades };
      this.tipoCarga = state.carga ?? 'inductiva';
      this.decimales = state.decimals;
      this.paso = 4;
      this.calcular();
    } catch (error) {
      this.resetearFormulario();
      this.errorEnlace = error instanceof Error ? error.message : 'No se pudo abrir el cálculo compartido.';
    }
  }

  /* Buscar por datos: el usuario marca lo que conoce y ve todo lo que sale con una sola fórmula */

  modo: 'ecuacion' | 'datos' = 'ecuacion';
  readonly busqueda = new BusquedaPorDatos('Análisis AC monofásico');
  readonly margenDato = `${MARGEN_DATO * 100} %`;

  elegirModo(modo: 'ecuacion' | 'datos'): void {
    this.modo = modo;
    this.errorEnlace = '';
  }

  private get catalogoBusqueda(): EquationCatalog {
    return Object.values(systems).find(s => s.label === this.busqueda.sistema)!.catalog;
  }

  get magnitudesBusqueda(): string[] {
    return magnitudesDe(this.catalogoBusqueda, this.subopciones[this.busqueda.sistema]);
  }

  get pideCargaBusqueda(): boolean {
    return pideCarga(this.catalogoBusqueda, this.busqueda.marcadas);
  }

  get convencionBusqueda(): { supuesto: string; detalle: string } {
    const base = this.convenciones[this.busqueda.sistema];
    return this.esSistemaTrifasico(this.busqueda.sistema)
      ? { supuesto: base.supuesto, detalle: `${base.detalle} R, X y Z son valores por fase en estrella; en triángulo, Z_Δ = 3·Z_Y.` } : base;
  }

  nombreBusqueda(variable: string): string {
    return this.nombreEnSistema(variable, this.busqueda.sistema);
  }

  unidadBusqueda(variable: string): string {
    return this.busqueda.unidades[variable] ?? unidadDe(variable);
  }

  /** Valor con su unidad, p. ej. «1,80 kVAr». Los que no tienen unidad van solos. */
  valorBusqueda(variable: string, valor: number): string {
    const unidad = this.unidadBusqueda(variable);
    return `${formatearNumero(valor / factorDe(unidad), this.busqueda.decimales)} ${unidad}`.trim();
  }

  cambiarUnidadBusqueda(variable: string, unidad: string): void {
    this.busqueda.unidades[variable] = unidad;
    if (this.busqueda.marcadas.includes(variable)) this.busqueda.invalidar();
    else this.busqueda.mensaje = this.busqueda.enlace = '';
  }

  cambiarCargaBusqueda(tipo: string): void {
    this.busqueda.carga = tipo as TipoCarga;
    this.busqueda.invalidar();
  }

  actualizarDecimalesBusqueda(): void {
    const { decimales } = this.busqueda;
    this.busqueda.decimales = Number.isFinite(decimales) ? Math.min(6, Math.max(0, Math.trunc(decimales))) : 2;
    this.busqueda.mensaje = this.busqueda.enlace = '';
  }

  buscar(): void {
    this.busqueda.buscar(this.catalogoBusqueda, v => `${this.nombreBusqueda(v)} (${v})`);
    this.scrollHacia(this.busqueda.error ? 'error-busqueda' : 'resultado-busqueda');
  }

  private restaurarBusqueda(state: NonNullable<ReturnType<typeof decodeSearch>>): void {
    this.modo = 'datos';
    this.busqueda.sistema = state.system;
    this.busqueda.limpiar();
    this.busqueda.marcadas = this.magnitudesBusqueda.filter(v => v in state.inputs);
    this.busqueda.formulario = { ...state.inputs };
    this.busqueda.unidades = state.unidades;
    this.busqueda.carga = state.carga;
    this.busqueda.decimales = state.decimals;
    this.buscar();
  }

  get textoBusqueda(): string {
    const { resultado, marcadas, formulario, sistema } = this.busqueda;
    if (!resultado) return '';
    const datos = marcadas.map(v => `${v} = ${`${formatearDato(formulario[v]!)} ${this.unidadBusqueda(v)}`.trim()}`).join('; ');
    const { supuesto, detalle } = this.convencionBusqueda;
    return [`${sistema} — Buscar por datos`, datos,
      ...(resultado.choques.length ? ['LOS DATOS NO SON COHERENTES'] : []),
      ...resultado.choques.flatMap(c => [
        ...(c.mensaje ? [c.mensaje] : []),
        ...(c.escrito !== undefined ? [`${c.variable} escrito: ${this.valorBusqueda(c.variable, c.escrito)}`] : []),
        ...c.valores.map(x => `${x.formula} da ${this.valorBusqueda(c.variable, x.valor)}`)]),
      ...resultado.hallazgos.map(h => `${h.variable} = ${this.valorBusqueda(h.variable, h.valor)} (${h.formula})`),
      `Convención: ${supuesto}. ${detalle}`, 'Calculadora eléctrica de Guillermo Vásquez.'].join('\n');
  }

  async copiarBusqueda(): Promise<void> {
    try {
      await this.escribirPortapapeles(this.textoBusqueda);
      this.busqueda.mensaje = 'Datos, resultados y fórmulas copiados.';
    } catch {
      this.busqueda.mensaje = 'El navegador no permitió copiar. Puedes seleccionar los resultados y copiarlos manualmente.';
    }
  }

  async compartirBusqueda(): Promise<void> {
    const { sistema, marcadas, formulario, unidades, carga, decimales } = this.busqueda;
    this.busqueda.enlace = encodeSearch(window.location.href, { system: sistema, unidades, decimals: decimales,
      inputs: Object.fromEntries(marcadas.map(v => [v, formulario[v]!])), carga: this.pideCargaBusqueda ? carga : 'inductiva' });
    try {
      await this.escribirPortapapeles(this.busqueda.enlace);
      this.busqueda.mensaje = 'Enlace copiado. Incluye los datos escritos.';
    } catch {
      this.busqueda.mensaje = 'Selecciona y copia el enlace que aparece debajo. Incluye los datos escritos.';
    }
  }

  readonly eligeUnidad = eligeUnidad;
  readonly mayusculas = mayusculas;
  readonly formulaDeLista = formulaDeLista;
  readonly unidadesDe = unidadesDe;
  readonly etiquetaMenu = etiquetaMenu;

  /** Unidad elegida para cada potencia, L y C. Se conserva al cambiar de ecuación. */
  unidades: Record<string, string> = unidadesIniciales();

  /** Da el signo a X, Q, sen φ y tan φ cuando la ecuación termina en una raíz. */
  tipoCarga: TipoCarga = 'inductiva';
  readonly tiposCarga: TipoCarga[] = ['inductiva', 'capacitiva'];

  cambiarTipoCarga(tipo: string): void {
    this.tipoCarga = tipo as TipoCarga;
    this.invalidarResultado();
  }

  unidadEntrada(variable: string): string {
    return this.unidades[variable] ?? (unidadDe(variable) || 'sin unidad');
  }

  /** Cambia la unidad de un dato. El número escrito no cambia: 5 W pasa a ser 5 kW. */
  cambiarUnidadDato(variable: string, unidad: string): void {
    this.unidades[variable] = unidad;
    this.invalidarResultado();
  }

  /** Cambia la unidad del resultado sin recalcular: 2.400 W pasa a mostrarse como 2,4 kW. */
  cambiarUnidadResultado(unidad: string): void {
    this.unidades[this.subopcionSeleccionada!] = unidad;
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
  }

  /** Qué supone cada módulo. Se muestra junto a la fórmula, en el resultado y en el texto copiado. */
  private readonly convenciones: Record<string, { supuesto: string; detalle: string }> = {
    'Sistemas monofásicos': { supuesto: 'Carga resistiva (cos φ = 1)',
      detalle: 'Si hay desfase, por ejemplo en un motor, usa Análisis AC monofásico.' },
    'Sistemas trifásicos': { supuesto: 'Sistema equilibrado con carga resistiva (cos φ = 1)',
      detalle: 'V e I de línea y potencia total. Si hay desfase, por ejemplo en un motor, usa Análisis AC trifásico.' },
    'Análisis AC monofásico': { supuesto: 'Circuito monofásico sinusoidal',
      detalle: 'V e I en valores eficaces. R y X son las partes resistiva y reactiva de la impedancia; Z es su módulo. X, Q, sen(φ) y tan(φ) son positivos en cargas inductivas y negativos en capacitivas.' },
    'Análisis AC reactancia': { supuesto: 'Circuito RLC serie',
      detalle: 'XL y XC se escriben sin signo. X = XL − XC es positiva si domina la bobina (carga inductiva) y negativa si domina el condensador (capacitiva). Z es el módulo de la impedancia.' },
    'Análisis AC trifásico': { supuesto: 'Sistema equilibrado',
      detalle: 'V e I de línea y potencias totales. X, Q, sen(φ) y tan(φ) son positivos en cargas inductivas y negativos en capacitivas.' }
  };

  get esTrifasico(): boolean {
    return this.esSistemaTrifasico(this.opcionSeleccionada ?? '');
  }

  private esSistemaTrifasico(sistema: string): boolean {
    return ['Sistemas trifásicos', 'Análisis AC trifásico'].includes(sistema);
  }

  get convencion(): { supuesto: string; detalle: string } | null {
    const base = this.convenciones[this.opcionSeleccionada ?? ''];
    if (!base) return null;
    if (!this.selectedEquation) return base;
    const supuesto = base.supuesto + (this.selectedEquation.signoPorCarga ? `, carga ${this.tipoCarga}` : '');
    if (!this.esTrifasico) return { supuesto, detalle: base.detalle };
    const conexion = this.usaImpedancia(this.selectedEquation)
      ? 'R, X y Z son valores por fase de una carga en estrella. En triángulo, Z_Δ = 3·Z_Y: divide R, X y Z entre 3 antes de escribirlos y multiplica por 3 si son el resultado.'
      : 'Vale para cargas en estrella y en triángulo.';
    return { supuesto, detalle: `${conexion} ${base.detalle}` };
  }

  /** Condiciones de toda la lista de ecuaciones trifásicas; se muestran una sola vez, encima. */
  get notaLista(): string {
    if (!this.esTrifasico) return '';
    const conImpedancia = this.getSubsubopciones().filter(e => this.usaImpedancia(e)).length;
    if (!conImpedancia) return 'V e I de línea, carga equilibrada en estrella o en triángulo.';
    return conImpedancia === this.getSubsubopciones().length
      ? 'V e I de línea, carga equilibrada en estrella; R, X y Z por fase. En triángulo, Z_Δ = 3·Z_Y.'
      : 'V e I de línea, carga equilibrada en estrella o en triángulo. Las fórmulas con R, X o Z usan valores por fase en estrella; en triángulo, Z_Δ = 3·Z_Y.';
  }

  /** Fórmula elegida, con el signo menos si la carga es capacitiva y la raíz lo pierde. */
  get formulaMostrada(): string {
    return this.selectedEquation ? formulaAplicada(this.selectedEquation, this.tipoCarga) : '';
  }

  /** La conexión, estrella o triángulo, solo importa si la ecuación usa valores por fase. */
  usaImpedancia(ecuacion: Equation): boolean {
    return [ecuacion.formula.split(' = ')[0], ...ecuacion.variables].some(v => ['R', 'X', 'Z'].includes(v));
  }

  /** Separa los subíndices para la plantilla: «Z_Δ = 3» → ['Z', 'Δ', ' = 3']. Los impares son subíndices. */
  conSubindices(texto: string): string[] {
    return texto.split(/_(.)/);
  }

  nombreEntrada(variable: string): string {
    return this.nombreEnSistema(variable, this.opcionSeleccionada ?? '');
  }

  private nombreEnSistema(variable: string, sistema: string): string {
    const nombre = nombreDe(variable);
    if (!this.esSistemaTrifasico(sistema)) return nombre;
    if (['V', 'I'].includes(variable)) return `${nombre} de línea`;
    if (['R', 'X', 'Z'].includes(variable)) return `${nombre} por fase`;
    return nombre.startsWith('P') ? `${nombre} total` : nombre;
  }

  invalidarResultado(): void {
    this.resultado = null;
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
    this.variablesConError = [];
  }

  get resultadoFormateado(): string {
    return this.resultado === null ? '' : formatearNumero(this.resultado / factorDe(this.unidad), Math.min(Math.max(this.decimales || 0, 0), 6));
  }

  get textoResultado(): string {
    if (this.resultado === null || !this.selectedEquation) return '';
    const inputs = this.selectedEquation.variables.map(v => `${v} = ${formatearDato(this.formulario[v]!)} ${this.unidadEntrada(v)}`).join('; ');
    return `${this.opcionSeleccionada} — ${etiquetaMenu(this.subopcionSeleccionada ?? '')}\n${this.formulaMostrada}\n${inputs}\nResultado: ${this.resultadoFormateado} ${this.unidad || '(sin unidad)'}\nConvención: ${this.convencion?.supuesto}. ${this.convencion?.detalle}\nCalculadora eléctrica de Guillermo Vásquez.`;
  }

  async escribirPortapapeles(texto: string): Promise<void> {
    if (!navigator.clipboard?.writeText) throw new Error('Portapapeles no disponible');
    await navigator.clipboard.writeText(texto);
  }

  async copiarResultado(): Promise<void> {
    if (this.resultado === null) return;
    try {
      await this.escribirPortapapeles(this.textoResultado);
      this.mensajeAccion = 'Resultado, fórmula y datos copiados.';
    } catch {
      this.mensajeAccion = 'El navegador no permitió copiar. Puedes seleccionar el resultado y copiarlo manualmente.';
    }
  }

  async compartirCalculo(): Promise<void> {
    if (this.resultado === null || !this.selectedEquation) return;
    this.enlaceCompartido = encodeCalculation(window.location.href, {
      system: this.opcionSeleccionada!, target: this.subopcionSeleccionada!, equation: this.selectedEquation,
      inputs: this.formulario as Record<string, number>, unidades: this.unidades, carga: this.tipoCarga, decimals: this.decimales
    });
    try {
      await this.escribirPortapapeles(this.enlaceCompartido);
      this.mensajeAccion = 'Enlace copiado. Incluye la fórmula y los datos introducidos.';
    } catch {
      this.mensajeAccion = 'Selecciona y copia el enlace que aparece debajo. Incluye los datos introducidos.';
    }
  }

  /* Configuración de UI  */

  decimales: number = 2;                                  // cifras decimales elegidas
  conversiones: Conversions = this.crearConversiones(0);  // tabla inicial

  opcionesPrincipales: string[] = [
    'Sistemas monofásicos',
    'Sistemas trifásicos',
    'Análisis AC monofásico',
    'Análisis AC reactancia',
    'Análisis AC trifásico'
  ];

  subopciones: { [key: string]: string[] } = {
    'Sistemas monofásicos': ['P', 'R', 'I', 'V'],
    'Sistemas trifásicos': ['P', 'R', 'I', 'V'],
    'Análisis AC monofásico': ['P', 'S', 'Q', 'V', 'I', 'Z', 'R', 'X', 'cos(φ)', 'sen(φ)', 'tan(φ)'],
    'Análisis AC reactancia': ['ω', 'f', 'XL', 'XC', 'X', 'L', 'C', 'Z'],
    'Análisis AC trifásico': ['P', 'S', 'Q', 'V', 'I', 'Z', 'R', 'X', 'cos(φ)', 'sen(φ)', 'tan(φ)']
  };

  opcionSeleccionada: string | null = null;
  subopcionSeleccionada: string | null = null;
  subsubopcionSeleccionada: string | null = null;

  formulario: { [key: string]: number | null } = { input1: null, input2: null, input3: null };

  /** Resultado en la unidad base (W, VA, VAr, V, A, H, F…). La unidad elegida solo cambia cómo se muestra. */
  resultado: number | null = null;

  get unidad(): string {
    return this.unidades[this.subopcionSeleccionada ?? ''] ?? this.unidadBase;
  }

  get unidadBase(): string {
    return unidadDe(this.subopcionSeleccionada ?? '');
  }

  mostrarTodasEscalas: boolean = false;

  /** Escalas de las equivalencias. Las potencias no usan submúltiplos: en una instalación no se habla de mW. L y C, solo submúltiplos. */
  get prefijosMostrados(): (keyof Conversions)[] {
    if (esPotencia(this.subopcionSeleccionada ?? '')) {
      return this.mostrarTodasEscalas ? ['base', 'k', 'M', 'G', 'T'] : ['base', 'k', 'M'];
    }
    if (['L', 'C'].includes(this.subopcionSeleccionada ?? '')) {
      return this.mostrarTodasEscalas ? ['f', 'p', 'n', 'u', 'm', 'base'] : ['n', 'u', 'm', 'base'];
    }
    return this.mostrarTodasEscalas ? ['f', 'p', 'n', 'u', 'm', 'base', 'k', 'M', 'G', 'T'] : ['m', 'base', 'k', 'M'];
  }

  get etiquetaEscalas(): string {
    if (this.mostrarTodasEscalas) return 'Ver menos escalas';
    if (esPotencia(this.subopcionSeleccionada ?? '')) return 'Ver todas las escalas (hasta tera)';
    return ['L', 'C'].includes(this.subopcionSeleccionada ?? '') ? 'Ver todas las escalas (desde femto)' : 'Ver todas las escalas (femto a tera)';
  }

  /** Símbolo del prefijo para mostrarlo en pantalla (u → µ, base → sin prefijo). */
  simboloPrefijo(p: keyof Conversions): string {
    return p === 'base' ? '' : p === 'u' ? 'µ' : p;
  }

  selectedEquation: Equation | null = null;


  /* Bloque de Arrays con ecuaciones para cada variable electrica */


  monofasicoEquations = monofasicoEquations;
  trifasicoEquations = trifasicoEquations;
  acMonofasicoEquations = acMonofasicoEquations;
  acVelocidadEquations = acVelocidadEquations;
  acGeneralEquations = acGeneralEquations;

  /*Getters para obtener los arrays de ecuaciones*/


  get equationVariableLabels(): string[] {
    return this.selectedEquation ? this.selectedEquation.variables : [];
  }

  /* Flujo guiado: se muestra un solo paso a la vez */

  readonly pasos = [
    { numero: 1, nombre: 'Sistema', id: 'paso-sistemas' },
    { numero: 2, nombre: 'Variable', id: 'paso-variables' },
    { numero: 3, nombre: 'Ecuación', id: 'paso-formulas' },
    { numero: 4, nombre: 'Datos y resultado', id: 'paso-formulario' }
  ];
  paso = 1;

  /** Último paso al que se puede entrar con lo elegido hasta ahora. */
  get pasoMaximo(): number {
    return this.selectedEquation ? 4 : this.subopcionSeleccionada ? 3 : this.opcionSeleccionada ? 2 : 1;
  }

  irAPaso(numero: number): void {
    if (numero < 1 || numero > this.pasoMaximo) return;
    this.paso = numero;
    this.scrollHacia(this.pasos[numero - 1].id, true);
  }

  /** Deja elegido y escrito el caso de 220 V y 10 A, sin calcularlo, para recorrerlo paso a paso. */
  private precargarEjemplo(): void {
    this.opcionSeleccionada = 'Sistemas trifásicos';
    this.subopcionSeleccionada = 'P';
    this.selectedEquation = this.trifasicoEquations['P'][0];
    this.formulario = { V: 220, I: 10 };
  }

  /*Lógica de selección y navegación contextual*/

  scrollHacia(id: string, enfocar = false): void {
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
          // El botón pulsado desaparece al cambiar de paso; el foco sigue al paso nuevo.
          if (enfocar) el.focus({ preventScroll: true });
        }
      }, 60);
    }
  }

  seleccionarOpcion(opcion: string): void {
    if (opcion === this.opcionSeleccionada) { this.irAPaso(2); return; }
    this.opcionSeleccionada = opcion;
    this.subopcionSeleccionada = null;
    this.subsubopcionSeleccionada = null;
    this.resetearFormulario();
    this.selectedEquation = null;
    this.errorMensaje = null;
    this.irAPaso(2);
  }

  seleccionarSubopcion(subopcion: string): void {
    if (subopcion === this.subopcionSeleccionada) { this.irAPaso(3); return; }
    this.subopcionSeleccionada = subopcion;
    this.subsubopcionSeleccionada = null;
    this.resetearFormulario();
    this.selectedEquation = null;
    this.errorMensaje = null;
    this.irAPaso(3);
  }

  getSubsubopciones(): Equation[] {
    if (!this.opcionSeleccionada || !this.subopcionSeleccionada) {
      return [];
    }
    switch (this.opcionSeleccionada) {
      case 'Sistemas monofásicos':
        return this.monofasicoEquations[this.subopcionSeleccionada] || [];
      case 'Sistemas trifásicos':
        return this.trifasicoEquations[this.subopcionSeleccionada] || [];
      case 'Análisis AC monofásico':
        return this.acMonofasicoEquations[this.subopcionSeleccionada] || [];
      case 'Análisis AC reactancia':
        return this.acVelocidadEquations[this.subopcionSeleccionada] || [];
      case 'Análisis AC trifásico':
        return this.acGeneralEquations[this.subopcionSeleccionada] || [];
      default:
        return [];
    }
  }

  seleccionarSubsubopcion(index: number): void {
    if (!this.subopcionSeleccionada) { return; }
    if (this.getSubsubopciones()[index] === this.selectedEquation) { this.irAPaso(4); return; }
    switch (this.opcionSeleccionada) {
      case 'Sistemas monofásicos':
        this.selectedEquation = this.monofasicoEquations[this.subopcionSeleccionada][index];
        break;
      case 'Sistemas trifásicos':
        this.selectedEquation = this.trifasicoEquations[this.subopcionSeleccionada][index];
        break;
      case 'Análisis AC monofásico':
        this.selectedEquation = this.acMonofasicoEquations[this.subopcionSeleccionada][index];
        break;
      case 'Análisis AC reactancia':
        this.selectedEquation = this.acVelocidadEquations[this.subopcionSeleccionada][index];
        break;
      case 'Análisis AC trifásico':
        this.selectedEquation = this.acGeneralEquations[this.subopcionSeleccionada][index];
        break;
    }
    this.resetearFormulario(true);
    this.errorMensaje = null;
    this.irAPaso(4);
  }

  /* Presets rápidos para reclutadores y evaluaciones en 1-clic */
  cargarPreset(tipo: 'trifasico-resistivo' | 'monofasico-residencial' | 'velocidad-red' | 'reactancia-inductiva'): void {
    this.errorMensaje = null;
    this.modo = 'ecuacion';
    this.unidades = unidadesIniciales();
    this.tipoCarga = 'inductiva';
    this.paso = 4;
    if (tipo === 'trifasico-resistivo') {
      this.opcionSeleccionada = 'Sistemas trifásicos';
      this.subopcionSeleccionada = 'P';
      this.selectedEquation = this.trifasicoEquations['P'][0];
      this.resetearFormulario(false);
      this.formulario = { 'V': 220, 'I': 10 };
      this.calcular();
    } else if (tipo === 'monofasico-residencial') {
      this.opcionSeleccionada = 'Sistemas monofásicos';
      this.subopcionSeleccionada = 'I';
      this.selectedEquation = this.monofasicoEquations['I'][0];
      this.resetearFormulario(false);
      this.formulario = { 'V': 120, 'R': 10 };
      this.calcular();
    } else if (tipo === 'velocidad-red') {
      this.opcionSeleccionada = 'Análisis AC reactancia';
      this.subopcionSeleccionada = 'ω';
      this.selectedEquation = this.acVelocidadEquations['ω'][0];
      this.resetearFormulario(false);
      this.formulario = { 'f': 60 };
      this.calcular();
    } else if (tipo === 'reactancia-inductiva') {
      this.opcionSeleccionada = 'Análisis AC reactancia';
      this.subopcionSeleccionada = 'XL';
      this.selectedEquation = this.acVelocidadEquations['XL'][0];
      this.resetearFormulario(false);
      this.formulario = { 'f': 60, 'L': 50 }; // mH
      this.calcular();
    }
  }

  /* Sección de Cálculo Seguro */
  calcular(): void {
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
    this.resultado = null;
    this.variablesConError = [];
    if (this.selectedEquation) {
      const { variables } = this.selectedEquation;
      const nombrar = (v: string) => `${this.nombreEntrada(v)} (${v})`;
      const datos = aUnidadBase(Object.fromEntries(variables.map(v => [v, this.formulario[v]])), this.unidades);
      const calculo = validarDatos(variables, datos, nombrar)
        ?? calcularValidado(this.selectedEquation, datos as Record<string, number>, nombrar);
      if ('mensaje' in calculo) {
        this.errorMensaje = calculo.mensaje;
        this.variablesConError = calculo.variables;
        this.scrollHacia('error-calculo');
        return;
      }

      this.resultado = aplicarCarga(this.selectedEquation, calculo.valor, this.tipoCarga);
      this.conversiones = this.crearConversiones(this.resultado);
      this.scrollHacia('paso-resultado');
    }
  }

  /*Auxiliares UI*/


  resetearFormulario(resetInputs = true): void {
    this.errorEnlace = '';
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
    this.variablesConError = [];
    if (resetInputs) {
      this.tipoCarga = 'inductiva';
      if (this.selectedEquation) {
        this.formulario = {};
        this.selectedEquation.variables.forEach(v => this.formulario[v] = null);
      } else {
        this.formulario = { input1: null, input2: null, input3: null };
      }
    }
    this.resultado = null;
    this.conversiones = this.crearConversiones(0);
  }

  actualizarDecimales(): void {
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.decimales = Number.isFinite(this.decimales) ? Math.min(6, Math.max(0, Math.trunc(this.decimales))) : 2;
    if (this.resultado !== null) {
      this.conversiones = this.crearConversiones(this.resultado);
    }
  }

  crearConversiones(valor: number): Conversions {
    const d = Math.min(Math.max(this.decimales || 0, 0), 6);
    const f = (v: number) => formatearNumero(v, d);

    return {
      f: f(valor * 1e15),
      p: f(valor * 1e12),
      n: f(valor * 1e9),
      u: f(valor * 1e6),
      m: f(valor * 1e3),
      base: f(valor),
      k: f(valor / 1e3),
      M: f(valor / 1e6),
      G: f(valor / 1e9),
      T: f(valor / 1e12)
    };
  }

  /* Control del Navbar idéntico al portafolio */
  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (typeof window !== 'undefined') {
      this.isScrolled = window.scrollY > 40;
    }
  }

  toggleMenu(): void {
    this.isOpen = !this.isOpen;
  }

  closeMenu(): void {
    this.isOpen = false;
  }

  /*Inicialización del DOM*/
  ngAfterViewInit(): void {
    // Si la página carga con scroll existente
    if (typeof window !== 'undefined') {
      this.isScrolled = window.scrollY > 40;
    }
  }
}
