import { Directive, ElementRef, HostListener, forwardRef, inject } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// Formato numérico de Colombia: punto para miles y coma decimal, 3.810,51.

function agrupar(texto: string): string {
  const [entero, decimal] = texto.split('.');
  const miles = entero.replace(/\B(?=(\d{3})+$)/g, '.');
  return decimal === undefined ? miles : `${miles},${decimal}`;
}

/**
 * Número con decimales fijos. Si el redondeo lo mostraría como cero, usa tres cifras significativas
 * (0,00381); por debajo de 10⁻⁶ y desde 10⁹, notación científica.
 */
export function formatearNumero(valor: number, decimales: number): string {
  if (!Number.isFinite(valor)) return '--';
  const fijo = valor.toFixed(decimales);
  const seriaCero = Number(fijo) === 0 && valor !== 0;
  if (seriaCero && Math.abs(valor) >= 1e-6) return formatearDato(Number(valor.toPrecision(3)));
  if (seriaCero || Math.abs(valor) >= 1e9) {
    return valor.toExponential(decimales).replace('.', ',');
  }
  return agrupar(fijo);
}

/** Número con todas sus cifras, para mostrar los datos introducidos. */
export function formatearDato(valor: number): string {
  const texto = String(valor);
  return texto.includes('e') ? texto.replace('.', ',') : agrupar(texto);
}

/**
 * Lee 3.810,51, 3810,51, 13.200 o 1,5e-6. También admite el punto decimal cuando no puede
 * ser un separador de miles (0.9, 12.7). Devuelve null si está vacío y NaN si no es un número.
 */
export function leerNumero(texto: string): number | null {
  const limpio = texto.trim().replace('−', '-');
  if (!limpio) return null;
  if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(limpio)) {
    return Number(limpio.replace(/\./g, '').replace(',', '.'));
  }
  if (/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(limpio)) {
    return Number(limpio.replace(',', '.'));
  }
  return NaN;
}

@Directive({
  selector: 'input[appNumeroCo]',
  standalone: true,
  exportAs: 'numeroCo',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => NumeroCoDirective), multi: true }]
})
export class NumeroCoDirective implements ControlValueAccessor {
  private readonly input: HTMLInputElement = inject(ElementRef).nativeElement;
  private alCambiar: (valor: number | null) => void = () => {};
  private alTocar: () => void = () => {};

  /** Valor leído, sin separador de miles, cuando el punto escrito podría entenderse de dos maneras. */
  interpretacion = '';

  @HostListener('input')
  alEscribir(): void {
    const valor = leerNumero(this.input.value);
    const ambiguo = this.input.value.includes('.') && valor !== null && Number.isFinite(valor);
    this.interpretacion = ambiguo ? String(valor).replace('.', ',') : '';
    this.alCambiar(valor);
  }

  @HostListener('blur')
  alSalir(): void { this.alTocar(); }

  writeValue(valor: number | null): void {
    this.interpretacion = '';
    this.input.value = valor === null || valor === undefined || !Number.isFinite(valor) ? '' : formatearDato(valor);
  }
  registerOnChange(fn: (valor: number | null) => void): void { this.alCambiar = fn; }
  registerOnTouched(fn: () => void): void { this.alTocar = fn; }
  setDisabledState(desactivado: boolean): void { this.input.disabled = desactivado; }
}
