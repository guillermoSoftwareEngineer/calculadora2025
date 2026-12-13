import { Equation, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { Component, AfterViewInit, OnInit, HostListener, inject, DestroyRef } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TOOL_PAGES, SITE_URL, ToolPage } from './tool-pages';
import { decodeCalculation, encodeCalculation } from './share-state';
import { CommonModule, DOCUMENT } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  imports: [CommonModule, FormsModule, NumeroCoDirective, FormulaComponent, RouterLink, RouterLinkActive],
  templateUrl: './calculadora.component.html',
  styleUrls: ['./calculadora.component.css']
})
export class CalculadoraComponent implements AfterViewInit, OnInit {

  /* Estado de la barra de navegación idéntico al portafolio */
  isOpen: boolean = false;
  isScrolled: boolean = false;
  errorMensaje: string | null = null;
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
        if (query.has('calc')) this.restaurarEnlace(SITE_URL + '?' + query.toString());
      });
    } else if (typeof window !== 'undefined') this.restaurarEnlace(window.location.href);
  }

  private actualizarMetadatos(): void {
    const name = this.tool?.title ?? 'Calculadora eléctrica';
    const description = this.tool?.description ?? 'Calculadora monofásica, trifásica y AC: potencia, corriente, voltaje, resistencia, factor de potencia, impedancia y reactancia.';
    const url = SITE_URL + (this.tool ? this.tool.path + '/' : '');
    this.titleService.setTitle(`${name} · Guillermo Vásquez · Ingeniero de Sistemas Aplicados`);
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
      const state = decodeCalculation(address);
      if (!state) return;
      this.opcionSeleccionada = state.system;
      this.subopcionSeleccionada = state.target;
      this.selectedEquation = state.equation;
      this.formulario = state.inputs;
      this.decimales = state.decimals;
      this.paso = 4;
      this.calcular();
    } catch (error) {
      this.resetearFormulario();
      this.errorEnlace = error instanceof Error ? error.message : 'No se pudo abrir el cálculo compartido.';
    }
  }

  unidadEntrada(variable: string): string {
    const units: Record<string, string> = { V: 'V', I: 'A', R: 'Ω', X: 'Ω', Z: 'Ω', XL: 'Ω', XC: 'Ω',
      W: 'W', VA: 'VA', VAR: 'VAR', kW: 'kW', kVA: 'kVA', kVAR: 'kVAR', f: 'Hz', L: 'H', C: 'F', 'ω': 'rad/s' };
    return units[variable] ?? 'sin unidad';
  }

  /** Qué supone cada módulo. Se muestra junto a la fórmula, en el resultado y en el texto copiado. */
  private readonly convenciones: Record<string, { supuesto: string; detalle: string }> = {
    'Sistemas monofásicos': { supuesto: 'Carga resistiva (cos φ = 1)',
      detalle: 'Si hay desfase, por ejemplo en un motor, usa Análisis AC coseno de φ.' },
    'Sistemas trifásicos': { supuesto: 'Estrella equilibrada con carga resistiva (cos φ = 1)',
      detalle: 'V e I de línea, R por fase y potencia total. Si hay desfase, por ejemplo en un motor, usa Análisis AC trifásico.' },
    'Análisis AC coseno de φ': { supuesto: 'Circuito monofásico sinusoidal',
      detalle: 'R es la parte resistiva de la impedancia, no su módulo.' },
    'Análisis AC velocidad angular': { supuesto: 'Circuito RLC serie',
      detalle: 'XL y XC se escriben sin signo; Z es el módulo de la impedancia.' },
    'Análisis AC trifásico': { supuesto: 'Estrella equilibrada',
      detalle: 'V e I de línea, R, X y Z por fase y potencias totales. X, VAR, sen(φ) y tan(φ) son positivos en cargas inductivas y negativos en capacitivas.' }
  };

  get convencion(): { supuesto: string; detalle: string } | null {
    return this.convenciones[this.opcionSeleccionada ?? ''] ?? null;
  }

  nombreEntrada(variable: string): string {
    const nombres: Record<string, string> = { V: 'Voltaje', I: 'Corriente', R: 'Resistencia', X: 'Reactancia', Z: 'Impedancia',
      XL: 'Reactancia inductiva', XC: 'Reactancia capacitiva', f: 'Frecuencia', L: 'Inductancia', C: 'Capacitancia',
      'ω': 'Velocidad angular', W: 'Potencia activa', kW: 'Potencia activa', VA: 'Potencia aparente', kVA: 'Potencia aparente',
      VAR: 'Potencia reactiva', kVAR: 'Potencia reactiva', 'cos(φ)': 'Factor de potencia', 'sen(φ)': 'Seno de φ', 'tan(φ)': 'Tangente de φ' };
    const nombre = nombres[variable] ?? variable;
    if (!['Sistemas trifásicos', 'Análisis AC trifásico'].includes(this.opcionSeleccionada ?? '')) return nombre;
    if (['V', 'I'].includes(variable)) return `${nombre} de línea`;
    if (['R', 'X', 'Z'].includes(variable)) return `${nombre} por fase`;
    return nombre.startsWith('Potencia') ? `${nombre} total` : nombre;
  }

  invalidarResultado(): void {
    this.resultado = null;
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
  }

  get resultadoFormateado(): string {
    return this.resultado === null ? '' : formatearNumero(this.resultado, Math.min(Math.max(this.decimales || 0, 0), 6));
  }

  get textoResultado(): string {
    if (this.resultado === null || !this.selectedEquation) return '';
    const inputs = this.selectedEquation.variables.map(v => `${v} = ${formatearDato(this.formulario[v]!)} ${this.unidadEntrada(v)}`).join('; ');
    return `${this.opcionSeleccionada} — ${this.subopcionSeleccionada}\n${this.selectedEquation.formula}\n${inputs}\nResultado: ${this.resultadoFormateado} ${this.unidad || '(sin unidad)'}\nConvención: ${this.convencion?.supuesto}. ${this.convencion?.detalle}\nCalculadora eléctrica de Guillermo Vásquez.`;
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
      inputs: this.formulario as Record<string, number>, decimals: this.decimales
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
    'Análisis AC coseno de φ',
    'Análisis AC velocidad angular',
    'Análisis AC trifásico'
  ];

  subopciones: { [key: string]: string[] } = {
    'Sistemas monofásicos': ['Vatios', 'Resistencia', 'Corriente', 'Voltaje'],
    'Sistemas trifásicos': ['Vatios', 'Resistencia', 'Corriente', 'Voltaje'],
    'Análisis AC coseno de φ': ['Potencia', 'VA', 'Corriente', 'Resistencia', 'Voltaje', 'coseno de φ'],
    'Análisis AC velocidad angular': ['Frecuencia Angular (ω)', 'Reactancia Inductiva (XL)', 'Reactancia Capacitiva (XC)', 'Impedancia (Z)'],
    'Análisis AC trifásico': ['KVAR', 'KW', 'KVA', 'X', 'I', 'V', 'R', 'W', 'tan(φ)', 'cos(φ)', 'sen(φ)']
  };

  opcionSeleccionada: string | null = null;
  subopcionSeleccionada: string | null = null;
  subsubopcionSeleccionada: string | null = null;

  formulario: { [key: string]: number | null } = { input1: null, input2: null, input3: null };

  resultado: number | null = null;
  unidad: string = '';

  /* Panel de conversiones: unidad base (W, VA, VAR) y factor respecto a la unidad del resultado (kW → W = 1000) */
  unidadBase: string = '';
  factorBase: number = 1;
  mostrarTodasEscalas: boolean = false;

  private readonly prefijosBasicos: (keyof Conversions)[] = ['m', 'base', 'k', 'M'];
  private readonly prefijosCompletos: (keyof Conversions)[] = ['f', 'p', 'n', 'u', 'm', 'base', 'k', 'M', 'G', 'T'];

  get prefijosMostrados(): (keyof Conversions)[] {
    return this.mostrarTodasEscalas ? this.prefijosCompletos : this.prefijosBasicos;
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
    this.subopcionSeleccionada = 'Vatios';
    this.selectedEquation = this.trifasicoEquations['Vatios'][0];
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
      case 'Análisis AC coseno de φ':
        return this.acMonofasicoEquations[this.subopcionSeleccionada] || [];
      case 'Análisis AC velocidad angular':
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
      case 'Análisis AC coseno de φ':
        this.selectedEquation = this.acMonofasicoEquations[this.subopcionSeleccionada][index];
        break;
      case 'Análisis AC velocidad angular':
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
    this.paso = 4;
    if (tipo === 'trifasico-resistivo') {
      this.opcionSeleccionada = 'Sistemas trifásicos';
      this.subopcionSeleccionada = 'Vatios';
      this.selectedEquation = this.trifasicoEquations['Vatios'][0];
      this.resetearFormulario(false);
      this.formulario = { 'V': 220, 'I': 10 };
      this.calcular();
    } else if (tipo === 'monofasico-residencial') {
      this.opcionSeleccionada = 'Sistemas monofásicos';
      this.subopcionSeleccionada = 'Corriente';
      this.selectedEquation = this.monofasicoEquations['Corriente'][0];
      this.resetearFormulario(false);
      this.formulario = { 'V': 120, 'R': 10 };
      this.calcular();
    } else if (tipo === 'velocidad-red') {
      this.opcionSeleccionada = 'Análisis AC velocidad angular';
      this.subopcionSeleccionada = 'Frecuencia Angular (ω)';
      this.selectedEquation = this.acVelocidadEquations['Frecuencia Angular (ω)'][0];
      this.resetearFormulario(false);
      this.formulario = { 'f': 60 };
      this.calcular();
    } else if (tipo === 'reactancia-inductiva') {
      this.opcionSeleccionada = 'Análisis AC velocidad angular';
      this.subopcionSeleccionada = 'Reactancia Inductiva (XL)';
      this.selectedEquation = this.acVelocidadEquations['Reactancia Inductiva (XL)'][0];
      this.resetearFormulario(false);
      this.formulario = { 'f': 60, 'L': 0.05 };
      this.calcular();
    }
  }

  /* Sección de Cálculo Seguro */
  calcular(): void {
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
    this.resultado = null;
    if (this.selectedEquation) {
      for (const v of this.selectedEquation.variables) {
        if (this.formulario[v] == null || !Number.isFinite(+this.formulario[v]!)) {
          this.errorMensaje = `Por favor, ingrese un valor numérico para la magnitud ${v}. Ejemplo de formato: 3.810,51.`;
          return;
        }
      }
      const inputs: { [k: string]: number } = {};
      this.selectedEquation.variables.forEach(v => inputs[v] = +this.formulario[v]!);

      const signed = ['X', 'VAR', 'kVAR', 'sen(φ)', 'tan(φ)'];
      for (const [name, value] of Object.entries(inputs)) {
        if ((!signed.includes(name) && value < 0) ||
            (['cos(φ)', 'sen(φ)'].includes(name) && Math.abs(value) > 1)) {
          this.errorMensaje = 'Magnitud fuera de rango: use valores no negativos, cos(φ) entre 0 y 1 y sen(φ) entre -1 y 1. X, VAR y tan(φ) admiten signo.';
          return;
        }
      }
      for (const [part, total] of [['W', 'VA'], ['VAR', 'VA'], ['kW', 'kVA'], ['kVAR', 'kVA'], ['R', 'Z'], ['X', 'Z']]) {
        if (part in inputs && total in inputs && Math.abs(inputs[part]) > inputs[total]) {
          this.errorMensaje = `Datos incompatibles: |${part}| no puede superar ${total}.`;
          return;
        }
      }
      // Margen del 2 % para admitir valores redondeados por el usuario.
      const cos = inputs['cos(φ)'], sen = inputs['sen(φ)'], tan = inputs['tan(φ)'];
      const identidad = cos === undefined ? 1
        : sen !== undefined ? cos ** 2 + sen ** 2
        : tan !== undefined ? cos ** 2 * (1 + tan ** 2) : 1;
      if (Math.abs(identidad - 1) > 0.02) {
        this.errorMensaje = `Datos incompatibles: cos(φ) y ${sen !== undefined ? 'sen(φ)' : 'tan(φ)'} no corresponden al mismo ángulo. Revisa los valores o usa más decimales.`;
        return;
      }
      const res = this.selectedEquation.compute(inputs);
      if (!isFinite(res) || isNaN(res)) {
        this.errorMensaje = 'No se puede calcular con estos valores: hay una división por cero o una raíz de un número negativo. Revise que los datos sean físicamente compatibles.';
        this.resultado = null;
        return;
      }

      const target = this.subopcionSeleccionada ?? '';
      if ((['coseno de φ', 'cos(φ)'].includes(target) && (res < 0 || res > 1)) ||
          (target === 'sen(φ)' && Math.abs(res) > 1) ||
          (!['KVAR', 'X', 'tan(φ)', 'sen(φ)'].includes(target) && res < 0)) {
        this.errorMensaje = 'Los datos producen un resultado fuera del dominio físico del modelo.';
        return;
      }

      this.resultado = res;
      this.asignarUnidad();
      if (!Number.isFinite(this.resultado * this.factorBase)) {
        this.resultado = null;
        this.unidad = '';
        this.unidadBase = '';
        this.factorBase = 1;
        this.errorMensaje = 'El resultado supera el rango numérico disponible. Revisa las unidades y magnitudes.';
        return;
      }
      this.conversiones = this.crearConversiones(this.resultado * this.factorBase);
      this.scrollHacia('paso-resultado');
    }
  }

  /*Auxiliares UI*/


  resetearFormulario(resetInputs = true): void {
    this.errorEnlace = '';
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.errorMensaje = null;
    if (resetInputs) {
      if (this.selectedEquation) {
        this.formulario = {};
        this.selectedEquation.variables.forEach(v => this.formulario[v] = null);
      } else {
        this.formulario = { input1: null, input2: null, input3: null };
      }
    }
    this.resultado = null;
    this.unidad = '';
    this.unidadBase = '';
    this.factorBase = 1;
    this.conversiones = this.crearConversiones(0);
  }

  asignarUnidad(): void {
    const s = this.subopcionSeleccionada || '';
    const mapa: { [k: string]: string } = {
      'Vatios': 'W', 'W': 'W', 'Potencia': 'W',
      'Resistencia': 'Ω', 'R': 'Ω', 'X': 'Ω', 'Impedancia (Z)': 'Ω',
      'Corriente': 'A', 'I': 'A',
      'Voltaje': 'V', 'V': 'V',
      'VA': 'VA',
      'Frecuencia Angular (ω)': 'rad/s',
      'Reactancia Inductiva (XL)': 'Ω',
      'Reactancia Capacitiva (XC)': 'Ω',
      // Las ecuaciones de estos tres bloques entregan kilo-unidades
      'KVAR': 'kVAR',
      'KW': 'kW',
      'KVA': 'kVA'
      // cos(φ), sen(φ), tan(φ): adimensionales → sin unidad ni panel de conversiones
    };
    this.unidad = mapa[s] ?? '';
    const kilo: Record<string, string> = { kVAR: 'VAR', kW: 'W', kVA: 'VA' };
    if (kilo[this.unidad]) {
      this.unidadBase = kilo[this.unidad];
      this.factorBase = 1000;
    } else {
      this.unidadBase = this.unidad;
      this.factorBase = 1;
    }
  }

  actualizarDecimales(): void {
    this.mensajeAccion = '';
    this.enlaceCompartido = '';
    this.decimales = Number.isFinite(this.decimales) ? Math.min(6, Math.max(0, Math.trunc(this.decimales))) : 2;
    if (this.resultado !== null) {
      this.conversiones = this.crearConversiones(this.resultado * this.factorBase);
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
