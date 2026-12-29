import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusquedaPorDatos, MARGEN_DATO, magnitudesDe, pideCarga } from './busqueda';
import { EquationCatalog, TipoCarga } from './equations';
import { FormulaComponent } from './formula.component';
import { NumeroCoDirective, formatearDato, formatearNumero } from './numero-co';
import { copiarTexto, desplazarHacia } from './pagina';
import { SelectorOpcionComponent } from './selector-opcion.component';
import { SharedSearch, decodeSearch, encodeSearch } from './share-search';
import { CONVENCIONES, SISTEMAS, VARIABLES_DE, esSistemaTrifasico, nombreEnSistema, systems } from './sistemas';
import { conSubindices, eligeUnidad, etiquetaMenu, factorDe, unidadDe, unidadesDe } from './variables';

/**
 * Modo «Buscar por datos»: se marca lo que se conoce y aparece todo lo que sale con una sola fórmula.
 * La calculadora lo descarga al abrirlo; no lo importes desde código que se cargue al inicio.
 */
@Component({
  selector: 'app-buscar-datos',
  standalone: true,
  imports: [CommonModule, FormsModule, NumeroCoDirective, FormulaComponent, SelectorOpcionComponent],
  templateUrl: './buscar-datos.component.html',
  styleUrls: ['./calculadora.component.css', './buscar-datos.component.css']
})
export class BuscarDatosComponent implements OnChanges, OnInit {
  readonly busqueda = new BusquedaPorDatos('Análisis AC monofásico');
  readonly margenDato = `${MARGEN_DATO * 100} %`;
  readonly opcionesPrincipales = SISTEMAS;
  readonly tiposCarga: TipoCarga[] = ['inductiva', 'capacitiva'];
  readonly eligeUnidad = eligeUnidad;
  readonly unidadesDe = unidadesDe;
  readonly etiquetaMenu = etiquetaMenu;
  errorEnlace = '';

  /** Búsqueda compartida que hay que abrir. */
  @Input() enlace: { direccion: string; ejemplo?: boolean } | null = null;
  /** La calculadora pregunta por aquí si un ejemplo borraría algo escrito por el usuario. */
  @Input() registro: { hayDatosEscritos: () => boolean } | null = null;
  private datosDeEjemplo = false;

  ngOnInit(): void {
    if (this.registro) this.registro.hayDatosEscritos = () =>
      !this.datosDeEjemplo && Object.values(this.busqueda.formulario).some(valor => valor !== null && valor !== undefined);
  }

  alEscribir(): void {
    this.datosDeEjemplo = false;
    this.busqueda.invalidar();
  }

  ngOnChanges(cambios: SimpleChanges): void {
    if (!cambios['enlace'] || !this.enlace) return;
    this.datosDeEjemplo = !!this.enlace.ejemplo;
    this.errorEnlace = '';
    try {
      const state = decodeSearch(this.enlace.direccion);
      if (state) this.restaurarBusqueda(state);
    } catch (error) {
      this.busqueda.limpiar();
      this.errorEnlace = error instanceof Error ? error.message : 'No se pudo abrir la búsqueda compartida.';
    }
  }

  private get catalogoBusqueda(): EquationCatalog {
    return Object.values(systems).find(s => s.label === this.busqueda.sistema)!.catalog;
  }

  get magnitudesBusqueda(): string[] {
    return magnitudesDe(this.catalogoBusqueda, VARIABLES_DE[this.busqueda.sistema]);
  }

  get pideCargaBusqueda(): boolean {
    return pideCarga(this.catalogoBusqueda, this.busqueda.marcadas);
  }

  get convencionBusqueda(): { supuesto: string; detalle: string } {
    const base = CONVENCIONES[this.busqueda.sistema];
    return esSistemaTrifasico(this.busqueda.sistema)
      ? { supuesto: base.supuesto, detalle: `${base.detalle} R, X y Z son valores por fase en estrella; en triángulo, Z_Δ = 3·Z_Y.` } : base;
  }

  nombreBusqueda(variable: string): string {
    return nombreEnSistema(variable, this.busqueda.sistema);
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

  conSubindices = conSubindices;

  buscar(): void {
    this.errorEnlace = '';
    this.busqueda.buscar(this.catalogoBusqueda, v => `${this.nombreBusqueda(v)} (${v})`);
    this.scrollHacia(this.busqueda.error ? 'error-busqueda' : 'resultado-busqueda');
  }

  private restaurarBusqueda(state: SharedSearch): void {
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
      `Convención: ${supuesto}. ${detalle}`, 'Calculadora de Sistemas Eléctricos de Guillermo Vásquez.'].join('\n');
  }

  scrollHacia(id: string): void {
    desplazarHacia(id);
  }

  async escribirPortapapeles(texto: string): Promise<void> {
    await copiarTexto(texto);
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
}
