import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BuscarDatosComponent } from './buscar-datos.component';
import { CalculadoraComponent } from './calculadora.component';
import { encodeCalculation } from './share-state';
import { ENLACES_ANTIGUOS } from './enlaces-antiguos.fixture';
import { unidadAntigua } from './enlaces-antiguos.unidades';
import { formatearNumero } from './numero-co';
import { mayusculas } from './variables';
import { provideRouter } from '@angular/router';

describe('Calculadora: renderizado y flujo de usuario', () => {
  let fixture: ComponentFixture<CalculadoraComponent>;
  let component: CalculadoraComponent;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CalculadoraComponent], providers: [provideRouter([])] }).compileComponents();
    window.scrollTo({ top: 0, behavior: 'instant' });
    fixture = TestBed.createComponent(CalculadoraComponent);
    component = fixture.componentInstance;
    page = fixture.nativeElement;
    spyOn(component, 'scrollHacia');
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('renderiza los cinco sistemas y muestra las instrucciones antes que la calculadora', () => {
    expect(page.querySelectorAll('.btn-option').length).toBe(5);
    const herramienta = page.querySelector('#paso-sistemas')!;
    const guia = page.querySelector('.instructions-panel')!;
    expect(guia.compareDocumentPosition(herramienta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  const botones = () => Array.from(page.querySelectorAll<HTMLButtonElement>('.btn-preset'));
  const escribir = async (campoId: string, valor: string) => {
    await fixture.whenStable();
    const campo = page.querySelector<HTMLInputElement>(`[id="${campoId}"]`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const pulsarBoton = (texto: string) => {
    Array.from(page.querySelectorAll('button')).find(b => b.textContent?.trim() === texto)!.click();
    fixture.detectChanges();
  };
  const esperarBusqueda = async (selector: string) => {
    for (let i = 0; i < 300 && !page.querySelector(selector); i++) {
      await new Promise(seguir => setTimeout(seguir, 10));
      fixture.detectChanges();
    }
  };

  it('se puede abrir con la página ya desplazada', () => {
    const relleno = document.body.appendChild(document.createElement('div'));
    relleno.style.height = '5000px';
    window.scrollTo({ top: 500, behavior: 'instant' });
    expect(window.scrollY).toBeGreaterThan(40);
    const otra = TestBed.createComponent(CalculadoraComponent);
    expect(() => otra.detectChanges()).not.toThrow();
    expect(otra.nativeElement.querySelector('#nav').classList).toContain('scrolled');
    otra.destroy();
    relleno.remove();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });

  it('ofrece seis ejemplos en el orden del menú de sistemas y cada uno muestra su resultado', () => {
    const sistemas = component.ejemplos.map(e => 'busqueda' in e ? 'Análisis AC monofásico' : e.sistema);
    const orden = sistemas.map(s => component.opcionesPrincipales.indexOf(s));
    expect(orden).toEqual([0, 1, 2, 3, 3, 4]);
    expect(botones().map(b => b.textContent!.trim())).toEqual(component.ejemplos.map(e => e.texto));
    expect(botones().slice(3, 5).map(b => b.textContent!.trim())).toEqual(['AC Reactancia: ω (60\u00a0Hz)', 'AC Reactancia: XL (60\u00a0Hz, 50\u00a0mH)']);
    const resultados = ['12,00 A', '3.810,51 W', '', '376,99 rad/s', '18,85 Ω', '-1,80 kVAr'];
    component.ejemplos.forEach((ejemplo, i) => {
      if ('busqueda' in ejemplo) return;
      component.cargarPreset(ejemplo.id);
      fixture.detectChanges();
      expect(`${page.querySelector('.res-num')?.textContent} ${page.querySelector('.res-unit')?.textContent}`).withContext(ejemplo.id).toBe(resultados[i]);
      expect(page.querySelector('.error-alert')).toBeNull();
    });
    expect(component.formulaMostrada).toBe('Q = -sqrt(S² - P²)');
  });

  it('el ejemplo de Buscar por datos abre el caso de Kuphaldt sin choques', async () => {
    botones()[2].click();
    fixture.detectChanges();
    await esperarBusqueda('.hallazgo');
    expect(Array.from(page.querySelectorAll('.hallazgo-valor')).map(e => e.textContent)).toEqual(['119,29 W', '169,20 VA', '119,92 VAr', '85,11 Ω', '1,01']);
    expect(page.querySelector('.choques')).toBeNull();
  });

  it('muestra los ejemplos completos en el paso 1 y plegados en los demás y al buscar por datos', () => {
    const plegado = () => page.querySelector('#lista-ejemplos')?.hasAttribute('hidden');
    expect(page.querySelector('.presets-panel')).not.toBeNull();
    expect(page.querySelector('.btn-ejemplos')).toBeNull();
    for (const paso of [2, 3, 4]) {
      component.irAPaso(paso);
      fixture.detectChanges();
      expect(page.querySelector('.presets-panel')).withContext(`paso ${paso}`).toBeNull();
      expect(plegado()).withContext(`paso ${paso}`).toBeTrue();
      pulsarBoton('Ver ejemplos');
      expect(plegado()).toBeFalse();
      expect(botones().length).toBe(6);
      expect(page.querySelector('.btn-ejemplos')!.getAttribute('aria-expanded')).toBe('true');
    }
    component.irAPaso(1);
    pulsarBoton('Buscar por datos');
    expect(plegado()).toBeTrue();
    expect(page.querySelectorAll('#ejemplos').length).toBe(1);
  });

  it('pide confirmación antes de reemplazar datos escritos, pero no los de otro ejemplo', async () => {
    botones()[1].click();
    fixture.detectChanges();
    pulsarBoton('Ver ejemplos');
    botones()[0].click();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).withContext('de un ejemplo a otro no pregunta').toBe('12,00');

    await escribir('input_V', '115');
    pulsarBoton('Ver ejemplos');
    botones()[1].click();
    fixture.detectChanges();
    expect(page.querySelector('#confirmar-ejemplo')?.textContent).toContain('Carga Trifásica Resistiva 220\u00a0V (10\u00a0A)');
    expect(page.querySelector<HTMLInputElement>('#input_V')!.value).toBe('115');
    pulsarBoton('Conservar mis datos');
    expect(page.querySelector('#confirmar-ejemplo')).toBeNull();
    expect(component.formulario).toEqual({ V: 115, R: 10 });

    botones()[1].click();
    fixture.detectChanges();
    pulsarBoton('Reemplazar');
    expect(component.formulario).toEqual({ V: 220, I: 10 });
    expect(page.querySelector('.res-num')?.textContent).toBe('3.810,51');
  });

  it('también pregunta desde el paso 1 y con datos llegados por un enlace', () => {
    component.restaurarEnlace('https://example.com/?' + ENLACES_ANTIGUOS[0][0]);
    component.irAPaso(1);
    fixture.detectChanges();
    botones()[1].click();
    fixture.detectChanges();
    expect(page.querySelector('#confirmar-ejemplo')).not.toBeNull();
    pulsarBoton('Conservar mis datos');
    expect(component.formulario).toEqual({ V: 120, R: 10 });
  });

  it('en Buscar por datos pregunta solo si el ejemplo reemplaza lo escrito en ese modo', async () => {
    pulsarBoton('Buscar por datos');
    await esperarBusqueda('app-buscar-datos');
    page.querySelector<HTMLInputElement>('input[name="conoce_V"]')!.click();
    fixture.detectChanges();
    await escribir('dato_V', '208');
    pulsarBoton('Ver ejemplos');
    botones()[2].click();
    fixture.detectChanges();
    expect(page.querySelector('#confirmar-ejemplo')).not.toBeNull();
    pulsarBoton('Conservar mis datos');
    expect(page.querySelector<HTMLInputElement>('#dato_V')!.value).toBe('208');

    botones()[0].click();
    fixture.detectChanges();
    expect(component.modo).withContext('los datos del otro modo se conservan').toBe('ecuacion');
    pulsarBoton('Buscar por datos');
    expect(page.querySelector<HTMLInputElement>('#dato_V')!.value).toBe('208');

    pulsarBoton('Ver ejemplos');
    botones()[2].click();
    fixture.detectChanges();
    pulsarBoton('Reemplazar');
    await fixture.whenStable();
    expect(page.querySelector<HTMLInputElement>('#dato_V')!.value).toBe('120');
    pulsarBoton('Ver ejemplos');
    botones()[2].click();
    fixture.detectChanges();
    expect(page.querySelector('#confirmar-ejemplo')).withContext('los datos son del ejemplo').toBeNull();
  });

  it('guía un paso a la vez con el ejemplo de 220 V y 10 A precargado', async () => {
    const visibles = () => ['sistemas', 'variables', 'formulas', 'formulario'].filter(id => page.querySelector('#paso-' + id));
    const pulsar = (texto: string) => {
      Array.from(page.querySelectorAll('button')).find(b => b.textContent?.trim() === texto)!.click();
      fixture.detectChanges();
    };
    expect(visibles()).toEqual(['sistemas']);
    expect(component.resultado).toBeNull();
    pulsar('Continuar');
    expect(visibles()).toEqual(['variables']);
    pulsar('Continuar');
    expect(visibles()).toEqual(['formulas']);
    pulsar('Continuar');
    await fixture.whenStable();
    expect(visibles()).toEqual(['formulario']);
    expect(page.querySelector<HTMLInputElement>('#input_V')!.value).toBe('220');
    expect(page.querySelector<HTMLInputElement>('#input_I')!.value).toBe('10');
    pulsar('CALCULAR');
    expect(page.querySelector('.res-num')?.textContent).toBe('3.810,51');
    expect(page.querySelector('.sr-only[role=status]')?.textContent).toBe('Resultado: 3.810,51 W');
    pulsar('Atrás');
    expect(visibles()).toEqual(['formulas']);
    expect(page.querySelector('#paso-resultado')).toBeNull();
  });

  it('al cambiar de sistema descarta el ejemplo y no deja saltar pasos', () => {
    component.seleccionarOpcion('Sistemas monofásicos');
    fixture.detectChanges();
    expect(component.paso).toBe(2);
    expect(component.selectedEquation).toBeNull();
    component.irAPaso(4);
    expect(component.paso).toBe(2);
    expect(page.querySelectorAll<HTMLButtonElement>('.paso')[3].disabled).toBeTrue();
  });

  it('permite recorrer todos los sistemas, variables y formulas sin errores de plantilla', () => {
    for (const system of component.opcionesPrincipales) {
      component.seleccionarOpcion(system);
      for (const variable of component.subopciones[system]) {
        component.seleccionarSubopcion(variable);
        component.getSubsubopciones().forEach((equation, index) => {
          component.seleccionarSubsubopcion(index);
          fixture.detectChanges();
          expect(page.querySelectorAll('.inputs-grid input:not([type=radio])').length).toBe(equation.variables.length + 1);
        });
      }
    }
  });

  it('acepta entradas decimales y oculta el resultado anterior al detectar datos invalidos', async () => {
    component.cargarPreset('monofasico-residencial');
    fixture.detectChanges();
    await fixture.whenStable();
    const input = page.querySelector<HTMLInputElement>('#input_R')!;
    input.value = '0.5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.formulario['R']).toBe(0.5);
    component.calcular();
    expect(component.resultado).toBe(240);
    component.formulario['R'] = null;
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('#paso-resultado')).toBeNull();
    expect(page.querySelector('.error-alert')).not.toBeNull();
    component.formulario['R'] = 0;
    component.calcular();
    expect(component.resultado).toBeNull();
    component.resetearFormulario();
    fixture.detectChanges();
    expect(page.querySelector('.error-alert')).toBeNull();
  });

  it('muestra kW como kW, convierte a W en las equivalencias y permite expandir escalas', () => {
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(2); // P = S·cos φ
    component.cambiarUnidadDato('S', 'kVA');
    component.cambiarUnidadResultado('kW');
    component.formulario = { S: 3, 'cos(φ)': 0.8 };
    component.calcular();
    fixture.detectChanges();
    expect(component.resultado).toBeCloseTo(2400, 8);
    expect(page.querySelector('.res-num')?.textContent).toBe('2,40');
    expect(component.unidad).toBe('kW');
    expect(component.unidadBase).toBe('W');
    expect(component.conversiones.base).toBe('2.400,00');
    expect(component.conversiones.k).toBe('2,40');
    expect(page.querySelector('.res-unit')?.textContent?.trim()).toBe('kW');
    const escalas = () => Array.from(page.querySelectorAll('.prefix-unit')).map(e => e.textContent);
    expect(escalas()).withContext('sin milivatios').toEqual(['W', 'kW', 'MW']);
    page.querySelector<HTMLButtonElement>('.btn-scales')!.click();
    fixture.detectChanges();
    expect(escalas()).toEqual(['W', 'kW', 'MW', 'GW', 'TW']);
    // En corriente los submúltiplos sí se usan, con el prefijo pegado a la unidad.
    component.mostrarTodasEscalas = false;
    component.cargarPreset('monofasico-residencial');
    fixture.detectChanges();
    expect(escalas()).toEqual(['mA', 'A', 'kA', 'MA']);
    page.querySelector<HTMLButtonElement>('.btn-scales')!.click();
    fixture.detectChanges();
    expect(escalas()).toEqual(['fA', 'pA', 'nA', 'µA', 'mA', 'A', 'kA', 'MA', 'GA', 'TA']);
  });

  it('rechaza factores imposibles, entradas infinitas y potencias incompatibles', () => {
    component.seleccionarOpcion('Análisis AC monofásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(0);
    for (const values of [{ V: 100, I: 10, 'cos(φ)': 1.2 }, { V: Infinity, I: 10, 'cos(φ)': 0.8 }, { V: -100, I: 10, 'cos(φ)': 0.8 }]) {
      component.formulario = values;
      component.calcular();
      expect(component.resultado).toBeNull();
      expect(component.errorMensaje).not.toBeNull();
    }
    component.seleccionarSubopcion('cos(φ)');
    component.seleccionarSubsubopcion(1);
    component.formulario = { P: 2000, S: 1000 };
    component.calcular();
    expect(component.resultado).toBeNull();
  });

  it('rechaza cos(φ) con sen(φ) o tan(φ) de otro ángulo y admite valores redondeados', () => {
    const casos: [string, number, Record<string, number>, boolean][] = [
      ['tan(φ)', 2, { 'sen(φ)': 0.9, 'cos(φ)': 0.9 }, false],
      ['tan(φ)', 2, { 'sen(φ)': 0.6, 'cos(φ)': 0.8 }, true],
      ['tan(φ)', 2, { 'sen(φ)': -0.44, 'cos(φ)': 0.9 }, true],
      ['sen(φ)', 2, { 'cos(φ)': 0.9, 'tan(φ)': 1 }, false],
      ['sen(φ)', 2, { 'cos(φ)': 0.9, 'tan(φ)': 0.484 }, true]
    ];
    component.seleccionarOpcion('Análisis AC trifásico');
    for (const [variable, indice, datos, valido] of casos) {
      component.seleccionarSubopcion(variable);
      component.seleccionarSubsubopcion(indice);
      component.formulario = datos;
      component.calcular();
      expect(component.resultado !== null).withContext(JSON.stringify(datos)).toBe(valido);
      expect(component.errorMensaje === null).toBe(valido);
    }
  });

  it('retira el aviso de enlace inválido al elegir otro cálculo', () => {
    component.restaurarEnlace('https://example.com/?calc=99');
    expect(component.errorEnlace).not.toBe('');
    component.cargarPreset('velocidad-red');
    expect(component.errorEnlace).toBe('');
  });

  it('conserva el signo capacitivo y no reduce a cero las escalas grandes', () => {
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('Q');
    component.seleccionarSubsubopcion(0);
    component.cambiarUnidadDato('S', 'kVA');
    component.cambiarUnidadResultado('kVAr');
    component.formulario = { S: 3, 'sen(φ)': -0.6 };
    component.calcular();
    fixture.detectChanges();
    expect(component.resultado).toBeCloseTo(-1800, 8);
    expect(component.unidad).toBe('kVAr');
    expect(component.unidadBase).toBe('VAr');
    expect(component.conversiones.base).toBe('-1.800,00');
    expect(component.conversiones.k).toBe('-1,80');
    expect(page.querySelector('.conversiones-grid')?.textContent).toContain('-0,0018');
  });

  it('lee y muestra números con formato colombiano', async () => {
    component.seleccionarOpcion('Sistemas trifásicos');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(0);
    fixture.detectChanges();
    await fixture.whenStable();
    const escribir = (id: string, texto: string) => {
      const input = page.querySelector<HTMLInputElement>(id)!;
      input.value = texto;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    escribir('#input_V', '13.200');
    expect(page.querySelector('.lectura-numero')?.textContent).toContain('Se lee como 13200 V');
    escribir('#input_I', '1,5');
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('34.294,61');
    expect(page.querySelector('.conversiones-grid')?.textContent).toContain('34.294,61');
    escribir('#input_I', '1,5,2');
    component.calcular();
    expect(component.resultado).toBeNull();
    expect(component.errorMensaje).toContain('3.810,51');
  });

  it('ordena la página: instrucciones, calculadora, ejemplos y herramientas', () => {
    const orden = ['.hero-description', '.instructions-panel', '#calculadora', '.presets-panel', '.tool-nav'].map(s => page.querySelector(s)!);
    for (let i = 1; i < orden.length; i++) {
      expect(orden[i - 1].compareDocumentPosition(orden[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('muestra qué supone cada módulo junto a los datos, en el resultado y al copiar', () => {
    for (const sistema of component.opcionesPrincipales) {
      component.seleccionarOpcion(sistema);
      expect(component.convencion).withContext(sistema).not.toBeNull();
    }
    component.cargarPreset('trifasico-resistivo');
    fixture.detectChanges();
    expect(page.querySelector('.convencion')?.textContent).toContain('cos φ = 1');
    expect(page.querySelector('.res-supuesto')?.textContent).toContain('carga resistiva (cos φ = 1)');
    expect(page.querySelector('label[for=input_V]')?.textContent).toContain('Voltaje de línea (V)');
    expect(component.textoResultado).toContain('cos φ = 1');
    expect(component.textoResultado).toContain('Calculadora de Sistemas Eléctricos de Guillermo Vásquez.');
    component.cargarPreset('monofasico-residencial');
    expect(component.nombreEntrada('V')).toBe('Voltaje');
  });

  it('nombra y marca solo los campos que causan el error, y los limpia al corregir', async () => {
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(3);
    component.formulario = { V: 220, 'cos(φ)': 0, R: 10 };
    component.calcular();
    fixture.detectChanges();
    const marcados = () => Array.from(page.querySelectorAll('input[aria-invalid=true]')).map(i => i.id);
    expect(marcados()).toEqual(['input_cos(φ)', 'input_R']);
    expect(component.resultado).toBeNull();
    component.formulario = { V: -220, 'cos(φ)': 0.8, R: 10 };
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.error-alert')?.textContent).toContain('Voltaje de línea (V) no puede tener un valor negativo');
    expect(marcados()).toEqual(['input_V']);
    component.formulario = { V: 220, 'cos(φ)': 0.8, R: 10 };
    component.calcular();
    fixture.detectChanges();
    expect(marcados()).toEqual([]);
    expect(component.resultado).toBeCloseTo((220 * 0.8) ** 2 / 10, 8);
  });

  it('muestra P, S y Q como magnitudes y deja W, VA y VAr solo como unidades', () => {
    const textos = () => Array.from(page.querySelectorAll('.btn-suboption')).map(b => b.textContent!.trim());
    component.seleccionarOpcion('Análisis AC trifásico');
    fixture.detectChanges();
    expect(textos()).toEqual(['Potencia activa (P)', 'Potencia aparente (S)', 'Potencia reactiva (Q)',
      'Voltaje (V)', 'Corriente (I)', 'Impedancia (Z)', 'Resistencia (R)', 'Reactancia (X)', 'Factor de potencia (cos φ)', 'Seno de φ', 'Tangente de φ']);
    component.seleccionarSubopcion('Q');
    component.seleccionarSubsubopcion(0);
    fixture.detectChanges();
    expect(page.querySelector('.var-badge')?.textContent).toBe('S');
    expect(page.querySelector('label')?.textContent).toContain('Potencia aparente total');
    expect(Array.from(page.querySelectorAll('app-selector-opcion label')).map(l => l.textContent!.trim())).toEqual(['VA', 'kVA']);
  });

  it('ofrece en cada módulo todas las variables de su catálogo', () => {
    const catalogos = [component.monofasicoEquations, component.trifasicoEquations, component.acMonofasicoEquations,
      component.acVelocidadEquations, component.acGeneralEquations];
    component.opcionesPrincipales.forEach((sistema, i) => {
      expect([...component.subopciones[sistema]].sort()).withContext(sistema).toEqual(Object.keys(catalogos[i]).sort());
    });
  });

  it('abre un enlace antiguo con kW y kVA y lo muestra con P y S', () => {
    component.restaurarEnlace('https://example.com/?calc=1&s=general&target=KW&eq=kW+%3D+kVA+*+cos%28%CF%86%29&d=2&kva=3&fp=0.8');
    fixture.detectChanges();
    expect(component.errorEnlace).toBe('');
    expect(component.resultado).toBeCloseTo(2400, 8);
    expect(component.textoResultado).toContain('Potencia activa (P)');
    expect(component.textoResultado).toContain('S = 3 kVA');
    expect(component.textoResultado).toContain('Resultado: 2,40 kW');
  });

  it('muestra en pantalla los 87 enlaces antiguos con el número y la unidad de antes', () => {
    for (const [consulta, resultado] of ENLACES_ANTIGUOS) {
      component.restaurarEnlace('https://example.com/?' + consulta);
      fixture.detectChanges();
      expect(page.querySelector('.res-num')?.textContent).withContext(consulta).toBe(formatearNumero(resultado, 2));
      expect(page.querySelector('.res-unit')?.textContent).withContext(consulta).toBe(unidadAntigua(consulta) || '(sin unidad)');
    }
  });

  it('el selector del dato conserva el número escrito y el del resultado solo cambia cómo se muestra', () => {
    const elegir = (nombre: string, unidad: string) => {
      page.querySelector<HTMLInputElement>(`input[name="${nombre}"][value="${unidad}"]`)!.click();
      fixture.detectChanges();
    };
    component.seleccionarOpcion('Análisis AC monofásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(1); // P = S·cos φ
    component.formulario = { S: 5, 'cos(φ)': 0.8 };
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('4,00');
    elegir('unidad_S', 'kVA');
    expect(component.formulario['S']).toBe(5);
    expect(page.querySelector('#paso-resultado')).withContext('hay que recalcular').toBeNull();
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('4.000,00');
    elegir('unidad_resultado', 'kW');
    expect(page.querySelector('.res-num')?.textContent).toBe('4,00');
    expect(page.querySelector('.sr-only[role=status]')?.textContent).toBe('Resultado: 4,00 kW');
    expect(page.querySelector('[role=radiogroup]')?.getAttribute('aria-label')).toBe('Unidad de Potencia aparente');
    // Los ejemplos vuelven a W: no heredan los kW elegidos antes.
    component.cargarPreset('trifasico-resistivo');
    expect(component.resultadoFormateado + ' ' + component.unidad).toBe('3.810,51 W');
  });

  it('compara las potencias en la misma unidad aunque se escriban en unidades distintas', () => {
    component.seleccionarOpcion('Análisis AC monofásico');
    component.seleccionarSubopcion('cos(φ)');
    component.seleccionarSubsubopcion(1); // cos φ = P/S
    component.formulario = { P: 4, S: 5000 };
    component.cambiarUnidadDato('P', 'kW');
    component.calcular();
    expect(component.resultado).toBeCloseTo(0.8, 10);
    component.cambiarUnidadDato('P', 'W');
    component.cambiarUnidadDato('S', 'kVA');
    component.formulario = { P: 6000, S: 5 };
    component.calcular();
    expect(component.errorMensaje).toContain('P no puede ser mayor que S');
  });

  it('no deja a la vista un resultado desactualizado al cambiar la unidad de un dato', async () => {
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(4); // P = Q / tan φ
    component.formulario = { Q: 1800, 'tan(φ)': 0.75 };
    component.calcular();
    spyOn(component, 'escribirPortapapeles').and.resolveTo();
    await component.compartirCalculo();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('2.400,00');
    page.querySelector<HTMLInputElement>('input[name="unidad_Q"][value="kVAr"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('#paso-resultado')).withContext('valor, equivalencias y botones').toBeNull();
    expect(page.querySelector('.sr-only[role=status]')?.textContent).withContext('lector de pantalla').toBe('');
    expect(page.querySelector('#enlace-calculo')).withContext('enlace anterior').toBeNull();
    expect(component.textoResultado).toBe('');
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('2.400.000,00');
  });

  for (const sistema of ['Análisis AC trifásico', 'Análisis AC monofásico']) it(`${sistema}: pide el tipo de carga solo donde falta el signo, con inductiva por defecto`, () => {
    component.seleccionarOpcion(sistema);
    const casos: [string, Record<string, number>, number][] = [
      ['Q = sqrt(S² - P²)', { S: 3000, P: 2400 }, 1800], ['X = sqrt(Z² - R²)', { Z: 10, R: 8 }, 6],
      ['sen(φ) = sqrt(1 - cos²(φ))', { 'cos(φ)': 0.8 }, 0.6], ['tan(φ) = sqrt(S² - P²) / P', { S: 3000, P: 2400 }, 0.75]
    ];
    const conTipo = Object.values(sistema === 'Análisis AC trifásico' ? component.acGeneralEquations : component.acMonofasicoEquations).flat().filter(e => e.signoPorCarga).map(e => e.formula);
    expect(conTipo.sort()).toEqual(casos.map(c => c[0]).sort());
    for (const [formula, datos, valor] of casos) {
      component.seleccionarSubopcion(formula.split(' = ')[0]);
      component.seleccionarSubsubopcion(component.getSubsubopciones().findIndex(e => e.formula === formula));
      component.formulario = datos;
      component.calcular();
      fixture.detectChanges();
      expect(component.tipoCarga).toBe('inductiva');
      expect(component.resultado).withContext(formula).toBeCloseTo(valor, 8);
      page.querySelector<HTMLInputElement>('input[name="tipo_carga"][value="capacitiva"]')!.click();
      fixture.detectChanges();
      expect(page.querySelector('#paso-resultado')).withContext('hay que recalcular').toBeNull();
      component.calcular();
      fixture.detectChanges();
      expect(component.resultado).withContext(formula).toBeCloseTo(-valor, 8);
      expect(page.querySelector('.res-supuesto')?.textContent).toContain('carga capacitiva');
      const aplicada = formula.replace(' = ', ' = -');
      for (const lugar of ['.active-formula-hud', '.result-formula']) {
        expect(page.querySelector(`${lugar} [role=img]`)?.getAttribute('aria-label')).withContext(lugar).toBe(aplicada);
      }
      expect(component.textoResultado).toContain(aplicada);
    }
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(0);
    fixture.detectChanges();
    expect(page.querySelector('input[name="tipo_carga"]')).toBeNull();
  });

  it('AC monofásico ofrece las 11 variables, la unidad de Q y un enlace que conserva la carga capacitiva', async () => {
    component.seleccionarOpcion('Análisis AC monofásico');
    expect(component.subopciones['Análisis AC monofásico']).toEqual(component.subopciones['Análisis AC trifásico']);
    component.seleccionarSubopcion('Q');
    component.seleccionarSubsubopcion(component.getSubsubopciones().findIndex(e => e.signoPorCarga));
    component.cambiarUnidadDato('S', 'kVA');
    component.cambiarUnidadResultado('kVAr');
    component.cambiarTipoCarga('capacitiva');
    component.formulario = { S: 1, P: 800 };
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('-0,60');
    expect(page.querySelector('.res-unit')?.textContent).toBe('kVAr');
    expect(page.querySelector('.convencion')?.textContent).toContain('Circuito monofásico sinusoidal, carga capacitiva');
    expect(page.querySelector('.convencion')?.textContent).not.toContain('línea');
    spyOn(component, 'escribirPortapapeles').and.resolveTo();
    await component.compartirCalculo();
    const enlace = component.enlaceCompartido;
    component.cargarPreset('trifasico-resistivo');
    component.restaurarEnlace(enlace);
    expect(component.resultadoFormateado + ' ' + component.unidad).toBe('-0,60 kVAr');
    expect(component.formulaMostrada).toBe('Q = -sqrt(S² - P²)');
  });

  it('muestra una sola vez, encima de la lista, las condiciones de las fórmulas trifásicas', () => {
    for (const sistema of ['Sistemas trifásicos', 'Análisis AC trifásico']) {
      component.seleccionarOpcion(sistema);
      for (const variable of component.subopciones[sistema]) {
        component.seleccionarSubopcion(variable);
        fixture.detectChanges();
        const notas = page.querySelectorAll('.nota-lista');
        expect(notas.length).withContext(variable).toBe(1);
        const lista = page.querySelector('.subsubopciones-list')!;
        expect(notas[0].compareDocumentPosition(lista) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        const nota = notas[0].textContent!;
        const conImpedancia = component.getSubsubopciones().some(e => /[RXZ]/.test(e.formula));
        expect(nota).withContext(variable).toContain('V e I de línea, carga equilibrada en estrella');
        expect(nota.includes('por fase') && nota.includes('ZΔ = 3·ZY')).withContext(variable).toBe(conImpedancia);
        page.querySelectorAll('.btn-formula').forEach(boton => expect(boton.children.length).withContext('solo la fórmula').toBe(1));
      }
    }
    component.seleccionarSubopcion('Z');
    component.seleccionarSubsubopcion(0);
    fixture.detectChanges();
    expect(page.querySelector('.convencion')?.textContent).toContain('ZΔ = 3·ZY');
    expect(page.querySelectorAll('.convencion sub').length).toBe(2);
    expect(page.querySelector('.convencion')?.textContent).toContain('equilibrado. R, X y Z');
    component.seleccionarOpcion('Análisis AC monofásico');
    component.seleccionarSubopcion('P');
    fixture.detectChanges();
    expect(page.querySelector('.nota-lista')).toBeNull();
  });

  it('despeja C y L en µF y mH, y el enlace conserva la unidad', async () => {
    component.seleccionarOpcion('Análisis AC reactancia');
    component.seleccionarSubopcion('C');
    component.seleccionarSubsubopcion(0); // C = 1/(2πf·XC)
    component.formulario = { f: 60, XC: 531 };
    component.calcular();
    fixture.detectChanges();
    expect(page.querySelector('.res-num')?.textContent).toBe('5,00');
    expect(page.querySelector('.res-unit')?.textContent).toBe('µF');
    expect(Array.from(page.querySelectorAll('.prefix-unit')).map(e => e.textContent)).toEqual(['nF', 'µF', 'mF', 'F']);
    spyOn(component, 'escribirPortapapeles').and.resolveTo();
    await component.compartirCalculo();
    const enlace = component.enlaceCompartido;
    component.cambiarUnidadResultado('F');
    component.restaurarEnlace(enlace);
    expect(component.resultadoFormateado + ' ' + component.unidad).toBe('5,00 µF');
    component.seleccionarSubopcion('L');
    component.seleccionarSubsubopcion(0); // L = XL/(2πf)
    component.formulario = { XL: 188, f: 1e4 };
    component.calcular();
    expect(component.resultadoFormateado + ' ' + component.unidad).toBe('2,99 mH');
  });

  it('cambiar µF por F borra el resultado y un enlace antiguo se abre en faradios', () => {
    component.restaurarEnlace('https://example.com/?' + ENLACES_ANTIGUOS.find(([consulta]) => consulta.endsWith('&f=60&c=0.0001'))![0]);
    fixture.detectChanges();
    expect(component.unidadEntrada('C')).toBe('F');
    expect(page.querySelector('.res-num')?.textContent).toBe('26,53');
    page.querySelector<HTMLInputElement>('input[name="unidad_C"][value="µF"]')!.click();
    fixture.detectChanges();
    expect(page.querySelector('#paso-resultado')).toBeNull();
    component.formulario['C'] = 100;
    component.calcular();
    expect(component.resultadoFormateado).toBe('26,53');
  });

  it('X = −√(Z² − R²) toma el signo de la carga capacitiva también en reactancia', () => {
    component.seleccionarOpcion('Análisis AC reactancia');
    component.seleccionarSubopcion('X');
    component.seleccionarSubsubopcion(3);
    component.cambiarTipoCarga('capacitiva');
    component.formulario = { Z: 13, R: 5 };
    component.calcular();
    expect(component.resultado).toBe(-12);
    expect(component.formulaMostrada).toBe('X = -sqrt(Z² - R²)');
    expect(component.convencion?.supuesto).toBe('Circuito RLC serie, carga capacitiva');
  });

  it('X = ±√(Z² − R²) aparece con ± en la lista de los tres módulos que la tienen', () => {
    for (const sistema of ['Análisis AC monofásico', 'Análisis AC reactancia', 'Análisis AC trifásico']) {
      component.seleccionarOpcion(sistema);
      component.seleccionarSubopcion('X');
      fixture.detectChanges();
      const formulas = Array.from(page.querySelectorAll('.btn-formula [role=img]')).map(e => e.getAttribute('aria-label'));
      expect(formulas).withContext(sistema).toContain('X = ±sqrt(Z² - R²)');
    }
  });

  describe('Buscar por datos', () => {
    const texto = (selector: string) => Array.from(page.querySelectorAll(selector)).map(e => e.textContent!.replace(/\s+/g, ' ').trim());
    const marcar = async (datos: Record<string, string>) => {
      for (const [variable, valor] of Object.entries(datos)) {
        page.querySelector<HTMLInputElement>(`input[name="conoce_${variable}"]`)!.click();
        fixture.detectChanges();
        await fixture.whenStable();
        const campo = page.querySelector<HTMLInputElement>(`[id="dato_${variable}"]`)!;
        campo.value = valor;
        campo.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      }
    };
    const pulsar = (nombre: string) => {
      Array.from(page.querySelectorAll('button')).find(b => b.textContent!.trim() === nombre)!.click();
      fixture.detectChanges();
    };
    let modo: BuscarDatosComponent;
    const visible = () => !page.querySelector('app-buscar-datos')?.closest('[hidden]');
    const abrir = async () => {
      for (let i = 0; i < 300 && !page.querySelector('app-buscar-datos'); i++) {
        await new Promise(seguir => setTimeout(seguir, 10));
        fixture.detectChanges();
      }
      modo = fixture.debugElement.query(By.directive(BuscarDatosComponent)).componentInstance;
      spyOn(modo, 'scrollHacia');
    };
    beforeEach(async () => {
      expect(page.querySelector('app-buscar-datos')).withContext('no se carga hasta abrirlo').toBeNull();
      pulsar('Buscar por datos');
      await abrir();
    });

    it('marca datos, escribe valores y muestra cada resultado con su fórmula', async () => {
      expect(page.querySelector('.pasos')).withContext('no se mezclan los dos modos').toBeNull();
      expect(page.querySelectorAll('.dato-conocido').length).toBe(11);
      await marcar({ V: '120', I: '1,41', R: '60', X: '60,319' });
      pulsar('BUSCAR RESULTADOS');
      expect(texto('.hallazgo-nombre')).toEqual(['Potencia activa', 'Potencia aparente', 'Potencia reactiva', 'Impedancia', 'Tangente de φ']);
      expect(texto('.hallazgo-valor')).toEqual(['119,29 W', '169,20 VA', '119,92 VAr', '85,11 Ω', '1,01']);
      expect(page.querySelector('.hallazgo app-formula [role=img]')?.getAttribute('aria-label')).toBe('P = I² * R');
      expect(page.querySelector('.choques')).toBeNull();
    });

    it('avisa cuáles fórmulas chocan y borra el resultado al corregir un dato', async () => {
      pulsar('Sistemas monofásicos');
      await marcar({ V: '120', I: '10', R: '20' });
      pulsar('BUSCAR RESULTADOS');
      expect(page.querySelector('.choques h3')?.textContent).toBe('Los datos no son coherentes');
      expect(page.querySelector('.choques')?.textContent).toContain('1 %');
      const potencia = Array.from(page.querySelectorAll('.choques li')).find(li => li.textContent!.includes('Potencia activa'))!;
      expect(Array.from(potencia.querySelectorAll('[role=img]')).map(e => e.getAttribute('aria-label'))).toEqual(['P = V² / R', 'P = I² * R', 'P = V * I']);
      expect(potencia.textContent).toContain('720,00 W');
      expect(modo.textoBusqueda).toContain('LOS DATOS NO SON COHERENTES');
      const campo = page.querySelector<HTMLInputElement>('#dato_R')!;
      campo.value = '12';
      campo.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(page.querySelector('#resultado-busqueda')).toBeNull();
      pulsar('BUSCAR RESULTADOS');
      expect(page.querySelector('.choques')).toBeNull();
      expect(texto('.hallazgo-valor')).toEqual(['1.200,00 W']);
    });

    it('aplica las validaciones de siempre y marca el campo que falla', async () => {
      pulsar('BUSCAR RESULTADOS');
      expect(texto('#error-busqueda')).toEqual(['Marca al menos un dato que conozcas.']);
      await marcar({ P: '1200', S: '1000' });
      pulsar('BUSCAR RESULTADOS');
      expect(texto('#error-busqueda')[0]).toContain('P no puede ser mayor que S');
      expect(page.querySelector('#dato_P')?.getAttribute('aria-invalid')).toBe('true');
      expect(page.querySelector('#resultado-busqueda')).toBeNull();
      page.querySelector<HTMLInputElement>('input[name="unidad_dato_S"][value="kVA"]')!.click();
      fixture.detectChanges();
      pulsar('BUSCAR RESULTADOS');
      expect(page.querySelector('#error-busqueda')).toBeNull();
    });

    it('comparte la búsqueda con sus unidades y el tipo de carga', async () => {
      await marcar({ P: '2,4', S: '3' });
      for (const [nombre, valor] of [['unidad_dato_P', 'kW'], ['unidad_dato_S', 'kVA'], ['tipo_carga_busqueda', 'capacitiva']]) {
        page.querySelector<HTMLInputElement>(`input[name="${nombre}"][value="${valor}"]`)!.click();
        fixture.detectChanges();
      }
      pulsar('BUSCAR RESULTADOS');
      page.querySelector<HTMLInputElement>('input[name="unidad_hallazgo_Q"][value="kVAr"]')!.click();
      fixture.detectChanges();
      const antes = texto('.hallazgo-valor');
      expect(antes).toEqual(['-1,80 kVAr', '0,80', '-0,75']);
      spyOn(modo, 'escribirPortapapeles').and.resolveTo();
      await modo.compartirBusqueda();
      const enlace = modo.busqueda.enlace;
      component.cargarPreset('trifasico-resistivo');
      fixture.detectChanges();
      expect(visible()).withContext('el ejemplo vuelve al modo de siempre').toBeFalse();
      modo.busqueda.limpiar();
      component.restaurarEnlace(enlace);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(visible()).toBeTrue();
      expect(texto('.hallazgo-valor')).toEqual(antes);
      expect(page.querySelector<HTMLInputElement>('#dato_P')!.value).toBe('2,4');
      component.restaurarEnlace('https://example.com/?' + ENLACES_ANTIGUOS[0][0]);
      fixture.detectChanges();
      expect(page.querySelector('#paso-resultado')).withContext('un enlace antiguo abre el modo de siempre').not.toBeNull();
      expect(visible()).toBeFalse();
    });

    it('conserva lo escrito al pasar al otro modo y volver', async () => {
      await marcar({ V: '120', R: '10' });
      pulsar('Elegir ecuación');
      expect(visible()).toBeFalse();
      expect(page.querySelector('.pasos')).not.toBeNull();
      pulsar('Buscar por datos');
      expect(visible()).toBeTrue();
      expect(page.querySelector<HTMLInputElement>('#dato_V')!.value).toBe('120');
    });

    it('explica que un enlace de búsqueda no sirve y deja empezar de nuevo', () => {
      component.restaurarEnlace('https://example.com/?buscar=1&s=ac&v=abc');
      fixture.detectChanges();
      expect(texto('#error-enlace-busqueda')[0]).toContain('no es compatible');
      expect(page.querySelector('#resultado-busqueda')).toBeNull();
      pulsar('BUSCAR RESULTADOS');
      expect(page.querySelector('#error-enlace-busqueda')).toBeNull();
    });

    it('recorre los cinco sistemas con todos los datos marcados sin errores de plantilla', () => {
      for (const sistema of component.opcionesPrincipales) {
        modo.busqueda.elegirSistema(sistema);
        for (const v of modo.magnitudesBusqueda) modo.busqueda.alternar(v, modo.magnitudesBusqueda);
        fixture.detectChanges();
        expect(page.querySelectorAll('#valores-busqueda input[id^="dato_"]').length).withContext(sistema).toBe(modo.magnitudesBusqueda.length);
        expect(page.textContent).not.toMatch(/[ΦΜ]/);
      }
    });
  });

  it('ningún texto en mayúsculas cambia φ, ω o µ por Φ, Ω o Μ', () => {
    expect(mayusculas('Análisis AC coseno de φ: ω en rad/s, 5 µF')).toBe('ANÁLISIS AC COSENO DE φ: ω EN RAD/S, 5 µF');
    const revisar = (lugar: string) => {
      // Φ y Μ no se usan en la app; Ω solo es la unidad ohmio.
      expect(page.textContent).withContext(lugar).not.toMatch(/[ΦΜ]/);
      page.querySelectorAll('*').forEach(e => {
        const propio = Array.from(e.childNodes).filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join('');
        if (/[α-ωµ]/.test(propio)) expect(getComputedStyle(e).textTransform).withContext(`${lugar}: ${propio.trim()}`).toBe('none');
      });
    };
    page.querySelector('details')!.open = true;
    for (const sistema of component.opcionesPrincipales) {
      component.seleccionarOpcion(sistema);
      fixture.detectChanges();
      expect(page.querySelector('.step-label')!.textContent).toBe('SELECCIONA LA VARIABLE OBJETIVO: ' + mayusculas(sistema));
      revisar(sistema);
      for (const variable of component.subopciones[sistema]) {
        component.seleccionarSubopcion(variable);
        fixture.detectChanges();
        revisar(`${sistema}, ${variable}`);
        component.seleccionarSubsubopcion(0);
        fixture.detectChanges();
        revisar(`${sistema}, ${variable}, datos`);
      }
    }
    for (const { id } of component.ejemplos) {
      component.cargarPreset(id);
      fixture.detectChanges();
      revisar(id);
    }
  });

  it('no rechaza dos potencias iguales por el redondeo del computador', () => {
    expect(1.001 * 1000).toBeLessThan(1001);
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('cos(φ)');
    component.seleccionarSubsubopcion(0); // cos φ = P/S
    component.cambiarUnidadDato('S', 'kVA');
    component.formulario = { P: 1001, S: 1.001 };
    component.calcular();
    expect(component.errorMensaje).toBeNull();
    expect(component.resultado).toBe(1);
  });

  /*
   * Fuente externa: Tony R. Kuphaldt, Lessons in Electric Circuits, vol. II (AC), capítulo 11,
   * «Practical power factor correction». https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_11.html
   * Carga a 240 V y 9,615 A con 1,5 kW: el libro obtiene S = 2,308 kVA, cos φ = 0,65 y Q = 1,754 kVAr.
   */
  it('reproduce el ejemplo de Kuphaldt escribiendo y leyendo en kilounidades', () => {
    const resolver = (sistema: string, objetivo: string, formula: string, datos: Record<string, number>, unidades: Record<string, string>) => {
      component.seleccionarOpcion(sistema);
      component.seleccionarSubopcion(objetivo);
      component.seleccionarSubsubopcion(component.getSubsubopciones().findIndex(e => e.formula === formula));
      component.unidades = { ...component.unidades, ...unidades };
      component.formulario = datos;
      component.decimales = 3;
      component.calcular();
      return `${component.resultadoFormateado} ${component.unidad}`.trim();
    };
    const mono = 'Análisis AC monofásico';
    expect(resolver(mono, 'S', 'S = V * I', { V: 240, I: 9.615 }, { S: 'kVA' })).toBe('2,308 kVA');
    expect(resolver(mono, 'cos(φ)', 'cos(φ) = P / S', { P: 1.5, S: 2.308 }, { P: 'kW', S: 'kVA' })).toBe('0,650');
    // El triángulo de potencias es el mismo en monofásico y trifásico; aquí solo lo ofrece el módulo trifásico.
    expect(resolver('Análisis AC trifásico', 'S', 'S = sqrt(P² + Q²)', { P: 1.5, Q: 1754 }, { P: 'kW', Q: 'VAr', S: 'kVA' })).toBe('2,308 kVA');
  });

  it('anuncia el error a los lectores de pantalla y lo enlaza con el campo', () => {
    component.cargarPreset('monofasico-residencial');
    component.formulario = { V: 120, R: 0 };
    component.calcular();
    fixture.detectChanges();
    const alerta = page.querySelector('#error-calculo')!;
    expect(alerta.getAttribute('role')).toBe('alert');
    expect(alerta.textContent).toContain('Resistencia (R) no puede ser 0');
    expect(page.querySelector('#input_R')?.getAttribute('aria-describedby')).toBe('error-calculo');
    expect(page.querySelector('#input_V')?.hasAttribute('aria-describedby')).toBeFalse();
  });

  it('pide conexión en estrella solo cuando la ecuación usa R, X o Z', () => {
    component.seleccionarOpcion('Análisis AC trifásico');
    component.seleccionarSubopcion('P');
    component.seleccionarSubsubopcion(0); // P = √3·V·I·cos φ
    expect(component.convencion?.detalle).toContain('en estrella y en triángulo');
    component.seleccionarSubsubopcion(1); // P = 3·I²·R
    expect(component.convencion?.detalle).toContain('por fase de una carga en estrella');
  });

  it('normaliza decimales al rango entero permitido', () => {
    component.decimales = 2.7;
    component.actualizarDecimales();
    expect(component.decimales).toBe(2);
    component.decimales = 50;
    component.actualizarDecimales();
    expect(component.decimales).toBe(6);
  });

  it('muestra fórmula junto al resultado y copia datos y unidades', async () => {
    component.cargarPreset('trifasico-resistivo');
    fixture.detectChanges();
    const formula = page.querySelector('.result-formula app-formula')!;
    expect(formula.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('P = V * I * sqrt(3)');
    expect(formula.querySelector('.katex .sqrt')).not.toBeNull();
    const copy = spyOn(component, 'escribirPortapapeles').and.resolveTo();
    await component.copiarResultado();
    expect(copy).toHaveBeenCalledWith(jasmine.stringMatching('V = 220 V; I = 10 A'));
    expect(copy.calls.mostRecent().args[0]).toContain('3.810,51 W');
    expect(component.mensajeAccion).toContain('copiados');
  });

  it('restaura un enlace y recalcula sin confiar en un resultado de la URL', () => {
    const equation = component.acGeneralEquations['P'][0];
    const url = encodeCalculation(window.location.href, { system: 'Análisis AC trifásico', target: 'P',
      equation, inputs: { V: 220, I: 15, 'cos(φ)': 0.9 }, unidades: { P: 'W' }, decimals: 3 });
    component.restaurarEnlace(url + '&resultado=1');
    expect(component.resultado).toBeCloseTo(5144.190898, 5);
    expect(component.decimales).toBe(3);
    expect(component.selectedEquation).toBe(equation);
  });

  it('ofrece un enlace seleccionable cuando el portapapeles falla', async () => {
    component.cargarPreset('monofasico-residencial');
    spyOn(component, 'escribirPortapapeles').and.rejectWith(new Error('Sin permiso'));
    await component.compartirCalculo();
    fixture.detectChanges();
    expect(component.enlaceCompartido).toContain('v=120&r=10');
    expect(page.querySelector<HTMLInputElement>('#enlace-calculo')?.readOnly).toBeTrue();
    expect(component.mensajeAccion).toContain('Selecciona y copia');
    await component.copiarResultado();
    expect(component.mensajeAccion).toContain('no permitió copiar');
  });

  it('invalida el resultado al editar entradas y mantiene inputmode decimal', async () => {
    component.cargarPreset('monofasico-residencial');
    fixture.detectChanges();
    await fixture.whenStable();
    const input = page.querySelector<HTMLInputElement>('#input_R')!;
    expect(input.getAttribute('inputmode')).toBe('decimal');
    input.value = '20';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.resultado).toBeNull();
    expect(page.querySelector('#paso-resultado')).toBeNull();
    component.calcular();
    expect(component.resultado).toBe(6);
  });

  it('presenta un error visible para enlaces incompatibles y rechaza valores físicos inválidos', () => {
    component.restaurarEnlace('https://example.com/#/?calc=99');
    fixture.detectChanges();
    expect(component.errorEnlace).toContain('incompleto');
    expect(page.querySelector('[role="alert"]')).not.toBeNull();
    const url = encodeCalculation(window.location.href, { system: 'Análisis AC trifásico', target: 'P',
      equation: component.acGeneralEquations['P'][0], inputs: { V: 220, I: 15, 'cos(φ)': 2 }, unidades: { P: 'W' }, decimals: 2 });
    component.restaurarEnlace(url);
    expect(component.resultado).toBeNull();
    expect(component.errorMensaje).not.toBeNull();
  });
});
