import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Elige la unidad de una potencia: W o kW, VA o kVA, VAr o kVAr. */
@Component({
  selector: 'app-selector-unidad',
  standalone: true,
  template: `
    <span class="unidades" role="radiogroup" [attr.aria-label]="etiqueta">
      @for (opcion of opciones; track opcion) {
        <label [class.activa]="opcion === unidad">
          <input type="radio" [name]="nombre" [value]="opcion" [checked]="opcion === unidad" (change)="unidadChange.emit(opcion)" />
          {{ opcion }}
        </label>
      }
    </span>`,
  styles: [`
    .unidades { display: inline-flex; border: 1px solid var(--input-border); border-radius: var(--radius); }
    label { position: relative; display: flex; align-items: center; justify-content: center; min-width: 3.5rem; min-height: 2.75rem;
      padding: 0 0.75rem; font-family: var(--font-mono); font-size: 0.875rem; color: var(--muted); cursor: pointer; border-radius: calc(var(--radius) - 1px); }
    label:hover { color: var(--text); }
    label.activa { background: rgba(59, 130, 246, 0.22); color: var(--text); font-weight: 600; box-shadow: inset 0 0 0 1px var(--accent); }
    label:focus-within:has(:focus-visible) { outline: 2px solid var(--accent-soft); outline-offset: 2px; }
    input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  `]
})
export class SelectorUnidadComponent {
  @Input({ required: true }) opciones: string[] = [];
  @Input({ required: true }) unidad = '';
  @Input({ required: true }) nombre = '';
  @Input({ required: true }) etiqueta = '';
  @Output() unidadChange = new EventEmitter<string>();
}
