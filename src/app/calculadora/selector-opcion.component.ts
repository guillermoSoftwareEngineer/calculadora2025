import { Component, EventEmitter, Input, Output } from '@angular/core';

/** Elige una entre pocas opciones cortas: la unidad de una potencia o el tipo de carga. */
@Component({
  selector: 'app-selector-opcion',
  standalone: true,
  template: `
    <span class="opciones" role="radiogroup" [attr.aria-label]="etiqueta">
      @for (opcion of opciones; track opcion) {
        <label [class.activa]="opcion === valor">
          <input type="radio" [name]="nombre" [value]="opcion" [checked]="opcion === valor" (change)="valorChange.emit(opcion)" />
          {{ opcion }}
        </label>
      }
    </span>`,
  styles: [`
    .opciones { display: inline-flex; border: 1px solid var(--input-border); border-radius: var(--radius); }
    label { position: relative; display: flex; align-items: center; justify-content: center; min-width: 3.5rem; min-height: 2.75rem;
      padding: 0 0.75rem; font-family: var(--font-mono); font-size: 0.875rem; color: var(--muted); cursor: pointer; border-radius: calc(var(--radius) - 1px); }
    label:hover { color: var(--text); }
    label.activa { background: rgba(59, 130, 246, 0.22); color: var(--text); font-weight: 600; box-shadow: inset 0 0 0 1px var(--accent); }
    label:focus-within:has(:focus-visible) { outline: 2px solid var(--accent-soft); outline-offset: 2px; }
    input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
  `]
})
export class SelectorOpcionComponent {
  @Input({ required: true }) opciones: string[] = [];
  @Input({ required: true }) valor = '';
  @Input({ required: true }) nombre = '';
  @Input({ required: true }) etiqueta = '';
  @Output() valorChange = new EventEmitter<string>();
}
