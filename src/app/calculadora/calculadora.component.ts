import { Equation, TipoCarga, aplicarCarga, formulaAplicada, formulaDeLista, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { Component, OnInit, HostListener, Type, inject, DestroyRef } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TOOL_PAGES, SITE_URL, ToolPage } from './tool-pages';
import { decodeCalculation, encodeCalculation, esBusqueda } from './share-state';
import { CONVENCIONES, SISTEMAS, VARIABLES_DE, esSistemaTrifasico, nombreEnSistema } from './sistemas';
import { copiarTexto, desplazarHacia } from './pagina';
import { EJEMPLOS, Ejemplo } from './ejemplos';
import type { BuscarDatosComponent } from './buscar-datos.component';
import type { VisorLaminasComponent } from './visor-laminas.component';
import { LAMINAS } from './laminas';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { calcularValidado, validarDatos } from './validaciones';
import { aUnidadBase, conSubindices, eligeUnidad, esPotencia, etiquetaMenu, factorDe, mayusculas, unidadDe, unidadesDe, unidadesIniciales } from './variables';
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
export class CalculadoraComponent implements OnInit {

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
    this.onWindowScroll(); // la página puede abrirse ya desplazada; hay que saberlo antes de pintar la barra
    this.tool = this.route?.snapshot.data['tool'] ?? null;
    this.actualizarMetadatos();
    if (this.tool) {
      this.opcionSeleccionada = this.tool.system;
      this.subopcionSeleccionada = this.tool.target;
      this.selectedEquation = this.getSubsubopciones()[this.tool.equationIndex];
      this.formulario = { ...this.tool.inputs };
      this.datosDeEjemplo = true;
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
    const name = this.tool?.title ?? 'Calculadora de Sistemas Eléctricos';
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
      if (esBusqueda(address)) {
        this.enlaceBusqueda = { direccion: address };
        this.elegirModo('datos');
        return;
      }
      const state = decodeCalculation(address);
      if (!state) return;
      this.cerrarEjemplos();
      this.modo = 'ecuacion';
      this.opcionSeleccionada = state.system;
      this.subopcionSeleccionada = state.target;
      this.selectedEquation = state.equation;
      this.formulario = state.inputs;
      this.datosDeEjemplo = false;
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

  /** «Buscar por datos» va en su propio componente, que se descarga la primera vez que se abre. */
  modo: 'ecuacion' | 'datos' = 'ecuacion';
  /** Búsqueda compartida que se está abriendo. Es un objeto para poder abrir dos veces el mismo enlace. */
  enlaceBusqueda: { direccion: string; ejemplo?: boolean } | null = null;
  /** La búsqueda avisa por aquí si tiene datos escritos por el usuario. */
  readonly registroBusqueda = { hayDatosEscritos: () => false };

  componenteBusqueda: Type<BuscarDatosComponent> | null = null;
  falloBusqueda = false;

  elegirModo(modo: 'ecuacion' | 'datos'): void {
    this.cerrarEjemplos();
    this.modo = modo;
    this.errorEnlace = '';
    if (modo === 'datos') this.cargarBusqueda();
  }

  /** Importación dinámica y no @defer: pesa unos 3 kB menos al inicio y permite reintentar. */
  private async cargarBusqueda(): Promise<void> {
    this.falloBusqueda = false;
    try {
      this.componenteBusqueda ??= (await import('./buscar-datos.component')).BuscarDatosComponent;
    } catch {
      this.falloBusqueda = true;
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
  private readonly convenciones = CONVENCIONES;

  get esTrifasico(): boolean {
    return esSistemaTrifasico(this.opcionSeleccionada ?? '');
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

  readonly conSubindices = conSubindices;

  nombreEntrada(variable: string): string {
    return nombreEnSistema(variable, this.opcionSeleccionada ?? '');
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
    return `${this.opcionSeleccionada} — ${etiquetaMenu(this.subopcionSeleccionada ?? '')}\n${this.formulaMostrada}\n${inputs}\nResultado: ${this.resultadoFormateado} ${this.unidad || '(sin unidad)'}\nConvención: ${this.convencion?.supuesto}. ${this.convencion?.detalle}\nCalculadora de Sistemas Eléctricos de Guillermo Vásquez.`;
  }

  async escribirPortapapeles(texto: string): Promise<void> {
    await copiarTexto(texto);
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

  opcionesPrincipales = SISTEMAS;
  subopciones = VARIABLES_DE;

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
    this.cerrarEjemplos();
    this.paso = numero;
    this.scrollHacia(this.pasos[numero - 1].id, true);
  }

  /** Deja elegido y escrito el caso de 220 V y 10 A, sin calcularlo, para recorrerlo paso a paso. */
  private precargarEjemplo(): void {
    this.opcionSeleccionada = 'Sistemas trifásicos';
    this.subopcionSeleccionada = 'P';
    this.selectedEquation = this.trifasicoEquations['P'][0];
    this.formulario = { V: 220, I: 10 };
    this.datosDeEjemplo = true;
  }

  /*Lógica de selección y navegación contextual*/

  scrollHacia(id: string, enfocar = false): void {
    desplazarHacia(id, enfocar);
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

  /* Láminas de fórmulas: el visor se descarga la primera vez que se abre una */

  readonly laminas = LAMINAS;
  componenteLaminas: Type<VisorLaminasComponent> | null = null;
  pedidoLamina: { indice: number } | null = null;
  falloLaminas = false;

  async abrirLamina(indice: number): Promise<void> {
    this.falloLaminas = false;
    this.pedidoLamina = { indice };
    try {
      this.componenteLaminas ??= (await import('./visor-laminas.component')).VisorLaminasComponent;
    } catch {
      this.falloLaminas = true;
    }
  }

  /* Ejemplos rápidos: completos en el paso 1 y plegados mientras se escribe */

  readonly ejemplos = EJEMPLOS;
  ejemplosAbiertos = false;
  /** Ejemplo que espera a que el usuario acepte perder lo que escribió. */
  ejemploPendiente: Ejemplo | null = null;
  /** Los datos del formulario vienen de un ejemplo: reemplazarlos no borra nada del usuario. */
  private datosDeEjemplo = false;

  get ejemplosPlegados(): boolean {
    return this.modo === 'datos' || this.paso > 1;
  }

  alEscribir(): void {
    this.datosDeEjemplo = false;
    this.invalidarResultado();
  }

  /** Cada modo guarda sus propios datos, así que solo importan los del modo que abre el ejemplo. */
  private reemplazaDatos(ejemplo: Ejemplo): boolean {
    if ('busqueda' in ejemplo) return this.registroBusqueda.hayDatosEscritos();
    return !this.datosDeEjemplo && Object.values(this.formulario).some(valor => valor !== null && valor !== undefined);
  }

  elegirEjemplo(ejemplo: Ejemplo): void {
    if (this.reemplazaDatos(ejemplo)) {
      this.ejemploPendiente = ejemplo;
      this.scrollHacia('confirmar-ejemplo', true);
    } else this.cargarPreset(ejemplo.id);
  }

  conservarDatos(): void {
    this.ejemploPendiente = null;
    this.scrollHacia('ejemplos', true);
  }

  cargarPreset(id: string): void {
    const ejemplo = EJEMPLOS.find(e => e.id === id)!;
    this.cerrarEjemplos();
    if ('busqueda' in ejemplo) {
      this.enlaceBusqueda = { direccion: `${SITE_URL}?${ejemplo.busqueda}`, ejemplo: true };
      this.elegirModo('datos');
      return;
    }
    this.modo = 'ecuacion';
    this.unidades = { ...unidadesIniciales(), ...ejemplo.unidades };
    this.tipoCarga = ejemplo.carga ?? 'inductiva';
    this.opcionSeleccionada = ejemplo.sistema;
    this.subopcionSeleccionada = ejemplo.variable;
    this.selectedEquation = this.getSubsubopciones().find(e => e.formula === ejemplo.formula)!;
    this.resetearFormulario(false);
    this.formulario = { ...ejemplo.datos };
    this.datosDeEjemplo = true;
    this.paso = 4;
    this.calcular();
  }

  private cerrarEjemplos(): void {
    this.ejemplosAbiertos = false;
    this.ejemploPendiente = null;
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
}
