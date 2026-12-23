import { ChangeDetectorRef, Component, ElementRef, HostListener, Input, OnChanges, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ALTO_LAMINA, ANCHO_LAMINA, LAMINAS } from './laminas';

const PASO = 1.5;
const RADIO_LENTE = 90;
/** Ancho de lámina con el que sus fórmulas se leen bien dentro de la lente. */
const ANCHO_LEGIBLE = 1700;

/** Muestra una lámina a pantalla completa, con ampliación, arrastre y lupa. La calculadora lo descarga al abrirlo. */
@Component({
  selector: 'app-visor-laminas',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './visor-laminas.component.html',
  styleUrls: ['./visor-laminas.component.css']
})
export class VisorLaminasComponent implements OnChanges, OnDestroy {
  /** Lámina que hay que abrir. Es un objeto para poder abrir dos veces la misma. */
  @Input() pedido: { indice: number } | null = null;
  @ViewChild('dialogo', { static: true }) private dialogo!: ElementRef<HTMLDialogElement>;
  @ViewChild('lienzo', { static: true }) private lienzo!: ElementRef<HTMLElement>;
  private readonly cambios = inject(ChangeDetectorRef);

  readonly laminas = LAMINAS;
  readonly radio = RADIO_LENTE;
  indice = 0;
  /** 1 es la lámina completa en pantalla. */
  zoom = 1;
  lupa = false;
  lente: { x: number; y: number; fondoX: number; fondoY: number; ancho: number } | null = null;
  private anchoAjustado = 0;
  private arrastre: { x: number; y: number; izquierda: number; arriba: number } | null = null;

  get porcentaje(): number { return Math.round(this.zoom * 100); }
  get ancho(): number { return this.anchoAjustado * this.zoom; }
  get alto(): number { return this.ancho * ALTO_LAMINA / ANCHO_LAMINA; }
  /** Permite llegar a 1,5 veces el tamaño original, también en un teléfono. */
  get zoomMaximo(): number { return Math.max(3, 1.5 * ANCHO_LAMINA / (this.anchoAjustado || ANCHO_LAMINA)); }

  ngOnChanges(): void {
    if (!this.pedido) return;
    if (!this.dialogo.nativeElement.open) {
      this.dialogo.nativeElement.showModal();
      document.documentElement.style.overflow = 'hidden';
      // Con ratón la lupa sigue al puntero; en pantalla táctil estorbaría al desplazar.
      this.lupa = window.matchMedia('(hover: hover)').matches;
    }
    this.elegir(this.pedido.indice);
  }

  ngOnDestroy(): void { this.alCerrar(); }

  cerrar(): void { this.dialogo.nativeElement.close(); }

  alCerrar(): void {
    document.documentElement.style.overflow = '';
    this.lente = null;
    this.arrastre = null;
  }

  elegir(indice: number): void {
    this.indice = indice;
    this.zoom = 1;
    this.lente = null;
    this.medir();
  }

  @HostListener('window:resize')
  medir(): void {
    const { clientWidth, clientHeight } = this.lienzo.nativeElement;
    if (clientWidth) this.anchoAjustado = Math.min(clientWidth, clientHeight * ANCHO_LAMINA / ALTO_LAMINA);
  }

  acercar(): void { this.ampliar(this.zoom * PASO); }
  alejar(): void { this.ampliar(this.zoom / PASO); }

  /** Cambia la ampliación sin mover el punto indicado, o el centro si no se indica. */
  ampliar(zoom: number, clienteX?: number, clienteY?: number): void {
    const nuevo = Math.min(this.zoomMaximo, Math.max(1, zoom));
    const el = this.lienzo.nativeElement;
    const caja = el.getBoundingClientRect();
    const x = clienteX === undefined ? el.clientWidth / 2 : clienteX - caja.left;
    const y = clienteY === undefined ? el.clientHeight / 2 : clienteY - caja.top;
    const razon = nuevo / this.zoom;
    const izquierda = (el.scrollLeft + x) * razon - x;
    const arriba = (el.scrollTop + y) * razon - y;
    this.zoom = nuevo;
    this.lente = null;
    this.cambios.detectChanges(); // la hoja debe medir lo nuevo antes de desplazarla
    el.scrollLeft = izquierda;
    el.scrollTop = arriba;
  }

  alternarZoom(e: MouseEvent): void {
    this.ampliar(this.zoom > 1 ? 1 : 3, e.clientX, e.clientY);
  }

  alternarLupa(): void {
    this.lupa = !this.lupa;
    this.lente = null;
  }

  alTeclear(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+') this.acercar();
    else if (e.key === '-') this.alejar();
    else if (e.key === '0') this.ampliar(1);
    else return;
    e.preventDefault();
  }

  alPulsar(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button === 0 && this.zoom > 1) {
      const el = this.lienzo.nativeElement;
      this.arrastre = { x: e.clientX, y: e.clientY, izquierda: el.scrollLeft, arriba: el.scrollTop };
      this.lente = null;
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    } else this.alMover(e);
  }

  alMover(e: PointerEvent): void {
    if (this.arrastre) {
      this.lienzo.nativeElement.scrollLeft = this.arrastre.izquierda - (e.clientX - this.arrastre.x);
      this.lienzo.nativeElement.scrollTop = this.arrastre.arriba - (e.clientY - this.arrastre.y);
      return;
    }
    if (!this.lupa) return;
    const hoja = this.lienzo.nativeElement.firstElementChild!.getBoundingClientRect();
    const x = e.clientX - hoja.left, y = e.clientY - hoja.top;
    if (x < 0 || y < 0 || x > hoja.width || y > hoja.height) { this.lente = null; return; }
    const aumento = Math.max(2.5, ANCHO_LEGIBLE / hoja.width);
    // Con el dedo, la lente va encima para que la mano no la tape.
    const subir = e.pointerType === 'mouse' ? 0 : RADIO_LENTE + 40;
    this.lente = {
      x: e.clientX - RADIO_LENTE, y: Math.max(0, e.clientY - subir - RADIO_LENTE),
      fondoX: RADIO_LENTE - x * aumento, fondoY: RADIO_LENTE - y * aumento, ancho: hoja.width * aumento
    };
  }

  alSoltar(e: PointerEvent): void {
    this.arrastre = null;
    if (e.pointerType !== 'mouse') this.lente = null;
  }

  alSalir(): void {
    if (!this.arrastre) this.lente = null;
  }
}
