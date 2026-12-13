import { decodeCalculation, encodeCalculation, SharedCalculation } from './share-state';
import { acGeneralEquations, acMonofasicoEquations, acVelocidadEquations, monofasicoEquations, trifasicoEquations } from './equations';

describe('Cálculos compartidos con history y compatibilidad hash', () => {
  const base = 'https://example.com/calculadora2025/#/';
  const state = { system: 'Análisis AC trifásico', target: 'W', equation: acGeneralEquations['W'][0],
    inputs: { V: 220, I: 15, 'cos(φ)': 0.9 }, decimals: 4 };

  it('recupera fórmula, entradas y precisión sin cambiar la ruta del proyecto', () => {
    const link = encodeCalculation(base, state);
    expect(link).toContain('/calculadora2025/?calc=1');
    expect(link).toContain('v=220&i=15&fp=0.9');
    expect(decodeCalculation(link)).toEqual(state);
  });

  it('admite los cinco módulos, signos capacitivos y números pequeños', () => {
    const cases: Omit<SharedCalculation, 'decimals'>[] = [
      { system: 'Sistemas monofásicos', target: 'Vatios', equation: monofasicoEquations['Vatios'][0], inputs: { V: 120, R: 10 } },
      { system: 'Sistemas trifásicos', target: 'Vatios', equation: trifasicoEquations['Vatios'][0], inputs: { V: 220, I: 10 } },
      { system: 'Análisis AC coseno de φ', target: 'Potencia', equation: acMonofasicoEquations['Potencia'][0], inputs: { V: 100, I: 10, 'cos(φ)': 0.8 } },
      { system: 'Análisis AC velocidad angular', target: 'Reactancia Capacitiva (XC)', equation: acVelocidadEquations['Reactancia Capacitiva (XC)'][0], inputs: { f: 60, C: 1e-8 } },
      { system: 'Análisis AC trifásico', target: 'KVAR', equation: acGeneralEquations['KVAR'][2], inputs: { I: 10, X: -6 } }
    ];
    for (const item of cases) {
      const example = { ...item, decimals: 2 };
      expect(decodeCalculation(encodeCalculation(base, example))).toEqual(example);
    }
  });

  it('ignora enlaces normales y parámetros ajenos al cálculo', () => {
    expect(decodeCalculation(base)).toBeNull();
    expect(decodeCalculation(base + '?utm_source=portfolio')).toBeNull();
  });

  it('rechaza enlaces manipulados, versiones desconocidas y datos ausentes', () => {
    const valid = encodeCalculation(base, state);
    for (const [key, value] of [['calc', '99'], ['s', '__proto__'], ['target', 'constructor'], ['eq', 'inventada'], ['d', '8'], ['v', 'Infinity'], ['i', ''], ['fp', '0x10']]) {
      const url = new URL(valid);
      const params = new URLSearchParams(url.search);
      params.set(key, value);
      url.search = params.toString();
      expect(() => decodeCalculation(url.href)).toThrowError();
    }
    expect(() => decodeCalculation(valid + '&v=10')).toThrowError();
    expect(() => decodeCalculation(valid.replace('&i=15', ''))).toThrowError();
  });
});
