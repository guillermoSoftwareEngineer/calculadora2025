import { ChangeDetectionStrategy, Component, Input, OnChanges, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import katex from 'katex';
import { formulaALatex } from './formula';

/** Muestra una fórmula con KaTeX; los lectores de pantalla reciben el texto original. */
@Component({
  selector: 'app-formula',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span role="img" [attr.aria-label]="texto" [innerHTML]="html"></span>`,
  styles: `:host { display: inline-block; max-width: 100%; overflow-x: auto; overflow-y: hidden; padding: 0.15em 0; }`
})
export class FormulaComponent implements OnChanges {
  private readonly sanitizer = inject(DomSanitizer);
  texto = '';
  html: SafeHtml = '';

  /** LaTeX propio; si falta, se deduce del texto. */
  @Input() latex?: string;
  @Input({ required: true }) formula = '';

  ngOnChanges(): void {
    this.texto = this.formula;
    const codigo = katex.renderToString(this.latex ?? formulaALatex(this.formula), { output: 'html', displayMode: false });
    // Angular quitaría los estilos que KaTeX necesita. Es seguro porque las fórmulas solo
    // vienen de los catálogos del código, nunca del usuario ni de la URL.
    this.html = this.sanitizer.bypassSecurityTrustHtml(codigo);
  }
}
