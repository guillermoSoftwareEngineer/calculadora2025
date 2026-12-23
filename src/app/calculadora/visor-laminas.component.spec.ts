import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CalculadoraComponent } from './calculadora.component';
import { LAMINAS } from './laminas';
import { VisorLaminasComponent } from './visor-laminas.component';

describe('Visor de láminas', () => {
  let fixture: ComponentFixture<VisorLaminasComponent>;
  let visor: VisorLaminasComponent;
  let page: HTMLElement;
  const dialogo = () => page.querySelector('dialog')!;
  const lienzo = () => page.querySelector<HTMLElement>('.lienzo')!;
  const pulsar = (texto: string) => {
    Array.from(page.querySelectorAll('button')).find(b => b.textContent!.trim() === texto)!.click();
    fixture.detectChanges();
  };
  const puntero = (tipo: string, x: number, y: number, pointerType = 'mouse') => {
    lienzo().dispatchEvent(new PointerEvent(tipo, { clientX: x, clientY: y, pointerType, bubbles: true }));
    fixture.detectChanges();
  };
  const abrir = (indice: number) => {
    fixture.componentRef.setInput('pedido', { indice });
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(VisorLaminasComponent);
    visor = fixture.componentInstance;
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('abre la lámina pedida completa y libera la página al cerrar', () => {
    expect(dialogo().open).toBeFalse();
    abrir(1);
    expect(dialogo().open).toBeTrue();
    expect(page.querySelector('h2')!.textContent).toBe(LAMINAS[1].titulo);
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(visor.ancho).toBeLessThanOrEqual(lienzo().clientWidth);
    expect(visor.alto).toBeLessThanOrEqual(lienzo().clientHeight + 1);
    const cerrado = new Promise(seguir => dialogo().addEventListener('close', seguir));
    pulsar('Cerrar');
    expect(dialogo().open).toBeFalse();
    return cerrado.then(() => expect(document.documentElement.style.overflow).toBe(''));
  });

  it('amplía hasta superar el tamaño original, sin pasar de los límites', () => {
    abrir(0);
    const inicial = visor.ancho;
    pulsar('+');
    expect(visor.ancho).toBeCloseTo(inicial * 1.5, 5);
    for (let i = 0; i < 20; i++) visor.acercar();
    expect(visor.zoom).toBe(visor.zoomMaximo);
    expect(visor.ancho).toBeGreaterThanOrEqual(2800);
    for (let i = 0; i < 20; i++) visor.alejar();
    expect(visor.zoom).toBe(1);
  });

  it('al ampliar deja quieto el punto señalado', () => {
    abrir(0);
    visor.ampliar(2);
    const caja = lienzo().getBoundingClientRect();
    const x = caja.left + 60, y = caja.top + 50;
    const punto = () => {
      const hoja = page.querySelector('.hoja')!.getBoundingClientRect();
      return [(x - hoja.left) / hoja.width, (y - hoja.top) / hoja.height];
    };
    const antes = punto();
    visor.ampliar(4, x, y);
    expect(punto()[0]).toBeCloseTo(antes[0], 2);
    expect(punto()[1]).toBeCloseTo(antes[1], 2);
  });

  it('se maneja con el teclado y vuelve a empezar al cambiar de lámina', () => {
    abrir(0);
    const tecla = (key: string) => { dialogo().dispatchEvent(new KeyboardEvent('keydown', { key })); fixture.detectChanges(); };
    tecla('+');
    expect(visor.zoom).toBe(1.5);
    tecla('0');
    expect(visor.zoom).toBe(1);
    tecla('+');
    pulsar('2');
    expect(visor.zoom).toBe(1);
    expect(page.querySelector('.hoja img')!.getAttribute('src')).toBe(LAMINAS[1].archivo);
  });

  it('la lupa enseña agrandado el punto que hay bajo el puntero', () => {
    abrir(0);
    if (!visor.lupa) pulsar('Lupa');
    const hoja = page.querySelector('.hoja')!.getBoundingClientRect();
    puntero('pointermove', hoja.left + hoja.width / 4, hoja.top + hoja.height / 2);
    const lente = visor.lente!;
    expect(lente.ancho).toBeGreaterThanOrEqual(1700);
    // El centro de la lente cae a un cuarto del ancho y a media altura de la lámina.
    expect((visor.radio - lente.fondoX) / lente.ancho).toBeCloseTo(0.25, 3);
    expect((visor.radio - lente.fondoY) / (lente.ancho * 1900 / 2800)).toBeCloseTo(0.5, 3);
    expect(page.querySelector('.lente')).not.toBeNull();
    puntero('pointerleave', 0, 0);
    expect(page.querySelector('.lente')).toBeNull();
    pulsar('Lupa');
    puntero('pointermove', hoja.left + 10, hoja.top + 10);
    expect(page.querySelector('.lente')).toBeNull();
  });

  it('con el dedo, la lente queda por encima y desaparece al soltar', () => {
    abrir(0);
    if (!visor.lupa) pulsar('Lupa');
    const hoja = page.querySelector('.hoja')!.getBoundingClientRect();
    const y = hoja.bottom - 5;
    puntero('pointermove', hoja.left + 20, y, 'touch');
    expect(visor.lente!.y + visor.radio).toBeLessThan(y);
    puntero('pointerup', hoja.left + 20, y, 'touch');
    expect(visor.lente).toBeNull();
  });

  it('la calculadora lo carga al pulsar una lámina', async () => {
    await TestBed.resetTestingModule().configureTestingModule({ imports: [CalculadoraComponent], providers: [provideRouter([])] }).compileComponents();
    const calculadora = TestBed.createComponent(CalculadoraComponent);
    calculadora.detectChanges();
    const el: HTMLElement = calculadora.nativeElement;
    expect(el.querySelectorAll('.btn-lamina').length).toBe(2);
    expect(el.querySelector('app-visor-laminas')).toBeNull();
    el.querySelectorAll<HTMLButtonElement>('.btn-lamina')[1].click();
    for (let i = 0; i < 300 && !el.querySelector('dialog'); i++) {
      await new Promise(seguir => setTimeout(seguir, 10));
      calculadora.detectChanges();
    }
    expect(el.querySelector('dialog')!.open).toBeTrue();
    expect(el.querySelector('#titulo-lamina')!.textContent).toBe(LAMINAS[1].titulo);
    calculadora.destroy();
    expect(document.documentElement.style.overflow).toBe('');
  });
});
