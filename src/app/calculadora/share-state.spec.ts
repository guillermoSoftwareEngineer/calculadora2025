import { decodeCalculation, encodeCalculation, SharedCalculation } from './share-state';
import { acGeneralEquations, acMonofasicoEquations, acVelocidadEquations, monofasicoEquations, trifasicoEquations } from './equations';

import { ENLACES_ANTIGUOS } from './enlaces-antiguos.fixture';

describe('Cálculos compartidos con history y compatibilidad hash', () => {
  const base = 'https://example.com/calculadora2025/#/';
  const state = { system: 'Análisis AC trifásico', target: 'P', equation: acGeneralEquations['P'][0],
    inputs: { V: 220, I: 15, 'cos(φ)': 0.9 }, decimals: 4 };

  it('recupera fórmula, entradas y precisión sin cambiar la ruta del proyecto', () => {
    const link = encodeCalculation(base, state);
    expect(link).toContain('/calculadora2025/?calc=1');
    expect(link).toContain('v=220&i=15&fp=0.9');
    expect(decodeCalculation(link)).toEqual(state);
  });

  it('admite los cinco módulos, signos capacitivos y números pequeños', () => {
    const cases: Omit<SharedCalculation, 'decimals'>[] = [
      { system: 'Sistemas monofásicos', target: 'P', equation: monofasicoEquations['P'][0], inputs: { V: 120, R: 10 } },
      { system: 'Sistemas trifásicos', target: 'P', equation: trifasicoEquations['P'][0], inputs: { V: 220, I: 10 } },
      { system: 'Análisis AC coseno de φ', target: 'P', equation: acMonofasicoEquations['P'][0], inputs: { V: 100, I: 10, 'cos(φ)': 0.8 } },
      { system: 'Análisis AC velocidad angular', target: 'XC', equation: acVelocidadEquations['XC'][0], inputs: { f: 60, C: 1e-8 } },
      { system: 'Análisis AC trifásico', target: 'Q_kVAr', equation: acGeneralEquations['Q_kVAr'][2], inputs: { I: 10, X: -6 } }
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

  it('abre los 87 enlaces de la versión anterior con el mismo resultado', () => {
    const recuperadas = new Set<unknown>();
    for (const [consulta, resultado] of ENLACES_ANTIGUOS) {
      for (const direccion of ['https://example.com/calculadora2025/?' + consulta, 'https://example.com/calculadora2025/#/?' + consulta]) {
        const calculo = decodeCalculation(direccion)!;
        expect(Math.abs(calculo.equation.compute(calculo.inputs) - resultado)).withContext(consulta).toBeLessThanOrEqual(1e-12 * Math.abs(resultado));
        // El enlace nuevo del mismo cálculo también se vuelve a abrir igual.
        expect(decodeCalculation(encodeCalculation(base, calculo))).withContext(consulta).toEqual(calculo);
        recuperadas.add(calculo.equation);
      }
    }
    const catalogos = [monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations];
    const total = catalogos.flatMap(c => Object.values(c).flat()).length;
    expect(ENLACES_ANTIGUOS.length).toBe(87);
    expect(recuperadas.size).withContext('cada enlace abre una fórmula distinta').toBe(87);
    expect(total).toBeGreaterThanOrEqual(87);
  });
});
