import { decodeCalculation, encodeCalculation, SharedCalculation } from './share-state';
import { decodeSearch, encodeSearch, SharedSearch } from './share-search';
import { acGeneralEquations, acMonofasicoEquations, acVelocidadEquations, monofasicoEquations, trifasicoEquations } from './equations';

import { ENLACES_ANTIGUOS } from './enlaces-antiguos.fixture';
import { unidadAntigua } from './enlaces-antiguos.unidades';
import { aUnidadBase, factorDe, unidadDe } from './variables';

describe('Cálculos compartidos con history y compatibilidad hash', () => {
  const base = 'https://example.com/calculadora2025/#/';
  const state = { system: 'Análisis AC trifásico', target: 'P', equation: acGeneralEquations['P'][0],
    inputs: { V: 220, I: 15, 'cos(φ)': 0.9 }, unidades: { P: 'W' }, decimals: 4 };

  it('recupera fórmula, entradas y precisión sin cambiar la ruta del proyecto', () => {
    const link = encodeCalculation(base, state);
    expect(link).toContain('/calculadora2025/?calc=1');
    expect(link).toContain('v=220&i=15&fp=0.9');
    expect(decodeCalculation(link)).toEqual(state);
  });

  it('admite los cinco módulos, signos capacitivos y números pequeños', () => {
    const cases: Omit<SharedCalculation, 'decimals'>[] = [
      { system: 'Sistemas monofásicos', target: 'P', equation: monofasicoEquations['P'][0], inputs: { V: 120, R: 10 }, unidades: { P: 'W' } },
      { system: 'Sistemas trifásicos', target: 'P', equation: trifasicoEquations['P'][0], inputs: { V: 220, I: 10 }, unidades: { P: 'kW' } },
      { system: 'Análisis AC monofásico', target: 'P', equation: acMonofasicoEquations['P'][0], inputs: { V: 100, I: 10, 'cos(φ)': 0.8 }, unidades: { P: 'W' } },
      { system: 'Análisis AC reactancia', target: 'XC', equation: acVelocidadEquations['XC'][0], inputs: { f: 60, C: 1e-8 }, unidades: { C: 'F' } },
      { system: 'Análisis AC reactancia', target: 'C', equation: acVelocidadEquations['C'][0], inputs: { f: 60, XC: 531 }, unidades: { C: 'µF' } },
      { system: 'Análisis AC reactancia', target: 'X', equation: acVelocidadEquations['X'][1], inputs: { f: 60, L: 3, C: 5 }, unidades: { L: 'mH', C: 'µF' } },
      { system: 'Análisis AC trifásico', target: 'Q', equation: acGeneralEquations['Q'][2], inputs: { I: 10, X: -6 }, unidades: { Q: 'kVAr' } }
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
    for (const [key, value] of [['calc', '99'], ['s', '__proto__'], ['target', 'constructor'], ['eq', 'inventada'], ['d', '8'], ['v', 'Infinity'], ['i', ''], ['fp', '0x10'], ['u', 'MW'], ['u', 'kVA']]) {
      const url = new URL(valid);
      const params = new URLSearchParams(url.search);
      params.set(key, value);
      url.search = params.toString();
      expect(() => decodeCalculation(url.href)).toThrowError();
    }
    expect(() => decodeCalculation(valid + '&v=10')).toThrowError();
    expect(() => decodeCalculation(valid.replace('&i=15', ''))).toThrowError();
  });

  it('guarda la unidad de cada potencia y rechaza un dato repetido en dos unidades', () => {
    const calculo = { system: 'Análisis AC trifásico', target: 'S', equation: acGeneralEquations['S'][1],
      inputs: { P: 1.5, Q: 1754 }, unidades: { S: 'kVA', P: 'kW', Q: 'VAr' }, decimals: 3 };
    const link = encodeCalculation(base, calculo);
    expect(link).toContain('kw=1.5&var=1754&u=kVA');
    expect(decodeCalculation(link)).toEqual(calculo);
    expect(() => decodeCalculation(link + '&w=1500')).toThrowError();
  });

  it('distingue mH de H y µF de F, y lee en H y F los enlaces antiguos', () => {
    const abrir = (datos: string) => decodeCalculation(base + '?calc=1&s=rlc&target=X&eq=' + encodeURIComponent('X = 2 * π * f * L - 1 / (2 * π * f * C)') + '&f=60&' + datos)!;
    expect(abrir('l=0.003&c=0.000005').unidades).toEqual({ L: 'H', C: 'F' });
    expect(abrir('mh=3&uf=5').unidades).toEqual({ L: 'mH', C: 'µF' });
    expect(() => abrir('mh=3&l=0.003&uf=5')).toThrowError();
  });

  it('guarda y abre una búsqueda por datos sin confundirla con un cálculo', () => {
    const unidades = { P: 'kW', S: 'kVA', Q: 'kVAr', L: 'mH', C: 'µF' };
    const busqueda: SharedSearch = { system: 'Análisis AC monofásico', inputs: { P: 2.4, S: 3 }, unidades, carga: 'capacitiva', decimals: 3 };
    const link = encodeSearch(base, busqueda);
    expect(link).toBe('https://example.com/calculadora2025/?buscar=1&s=ac&d=3&kw=2.4&kva=3&u=kVAr&carga=capacitiva');
    expect(decodeSearch(link)).toEqual(busqueda);
    expect(decodeCalculation(link)).toBeNull();
    const rlc: SharedSearch = { system: 'Análisis AC reactancia', inputs: { f: 60, L: 3, C: 5 }, unidades: { P: 'W', S: 'VA', Q: 'VAr', L: 'mH', C: 'µF' }, carga: 'inductiva', decimals: 2 };
    expect(decodeSearch(encodeSearch(base, rlc))).toEqual(rlc);
    for (const [consulta] of ENLACES_ANTIGUOS) expect(decodeSearch('https://example.com/?' + consulta)).toBeNull();
  });

  it('rechaza búsquedas manipuladas o vacías', () => {
    for (const consulta of ['buscar=2&s=ac&v=120', 'buscar=1&s=otro&v=120', 'buscar=1&s=ac', 'buscar=1&s=ac&v=abc', 'buscar=1&s=ac&v=', 'buscar=1&s=ac&v=1&v=2',
      'buscar=1&s=ac&w=5&kw=5', 'buscar=1&s=ac&v=120&d=9', 'buscar=1&s=ac&v=120&u=MW', 'buscar=1&s=ac&v=120&carga=otra', 'buscar=1&s=__proto__&v=1']) {
      expect(() => decodeSearch('https://example.com/?' + consulta)).withContext(consulta).toThrowError();
    }
  });

  it('guarda el tipo de carga solo en las ecuaciones cuyo signo depende de él', () => {
    const calculo: SharedCalculation = { system: 'Análisis AC trifásico', target: 'Q', equation: acGeneralEquations['Q'].find(e => e.signoPorCarga)!,
      inputs: { S: 3000, P: 2400 }, unidades: { Q: 'VAr', S: 'VA', P: 'W' }, carga: 'capacitiva', decimals: 2 };
    const link = encodeCalculation(base, calculo);
    expect(link).toContain('carga=capacitiva');
    expect(decodeCalculation(link)).toEqual(calculo);
    expect(decodeCalculation(link.replace('&carga=capacitiva', ''))!.carga).toBe('inductiva');
    expect(() => decodeCalculation(link.replace('capacitiva', 'otra'))).toThrowError();
    expect(encodeCalculation(base, state)).not.toContain('carga=');
  });

  it('abre los 87 enlaces de la versión anterior con el mismo resultado y la misma unidad', () => {
    const recuperadas = new Set<unknown>();
    for (const [consulta, resultado] of ENLACES_ANTIGUOS) {
      const antiguo = new URLSearchParams(consulta);
      const unidad = unidadAntigua(consulta);
      for (const direccion of ['https://example.com/calculadora2025/?' + consulta, 'https://example.com/calculadora2025/#/?' + consulta]) {
        const calculo = decodeCalculation(direccion)!;
        const valor = calculo.equation.compute(aUnidadBase(calculo.inputs, calculo.unidades)) / factorDe(unidad);
        expect(Math.abs(valor - resultado)).withContext(consulta).toBeLessThanOrEqual(1e-12 * Math.abs(resultado));
        expect(calculo.unidades[calculo.target] ?? unidadDe(calculo.target)).withContext(consulta).toBe(unidad);
        // Los datos se muestran con el mismo número y la misma unidad que en el enlace.
        for (const [nombre, dato] of [['w', 'P W'], ['kw', 'P kW'], ['va', 'S VA'], ['kva', 'S kVA'], ['var', 'Q VAr'], ['kvar', 'Q kVAr']]) {
          if (!antiguo.has(nombre)) continue;
          const [variable, suUnidad] = dato.split(' ');
          expect(calculo.inputs[variable]).withContext(consulta).toBe(Number(antiguo.get(nombre)));
          expect(calculo.unidades[variable]).withContext(consulta).toBe(suUnidad);
        }
        // El enlace nuevo del mismo cálculo también se vuelve a abrir igual.
        expect(decodeCalculation(encodeCalculation(base, calculo))).withContext(consulta).toEqual(calculo);
        recuperadas.add(calculo.equation);
      }
    }
    expect(ENLACES_ANTIGUOS.length).toBe(87);
    // 87 enlaces, 84 fórmulas: tres de P estaban repetidas, una en W y otra en kW.
    expect(recuperadas.size).toBe(84);
  });
});
