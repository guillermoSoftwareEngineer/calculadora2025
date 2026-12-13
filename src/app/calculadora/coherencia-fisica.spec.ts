import { EquationCatalog, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import katex from 'katex';
import { Expresion, analizarFormula, formulaALatex } from './formula';
import { TOOL_PAGES } from './tool-pages';

/*
 * Cada circuito se resuelve desde la tensión y la impedancia de una fase con la ley de Ohm,
 * sin usar ninguna ecuación del catálogo. Los valores son distintos entre sí a propósito:
 * con I = R, por ejemplo, intercambiar ambas variables pasaría inadvertido.
 */
type Magnitudes = Record<string, number>;

function circuito(fases: 1 | 3, vFase: number, R: number, X: number): Magnitudes {
  const Z = Math.sqrt(R * R + X * X);
  const I = vFase / Z;
  const W = fases * I * I * R;
  const VAR = fases * I * I * X;
  const VA = fases * vFase * I;
  return {
    V: fases === 3 ? vFase * Math.sqrt(3) : vFase, I, R, X, Z, W, VAR, VA,
    kW: W / 1000, kVAR: VAR / 1000, kVA: VA / 1000,
    'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R
  };
}

function rlcSerie(R: number, f: number, L: number, C: number): Magnitudes {
  const w = 2 * Math.PI * f;
  const XL = w * L;
  const XC = 1 / (w * C);
  return { R, f, L, C, 'ω': w, XL, XC, Z: Math.sqrt(R * R + (XL - XC) * (XL - XC)) };
}

function evaluar(e: Expresion, datos: Magnitudes): number {
  switch (e.tipo) {
    case 'numero': return e.valor;
    case 'variable': return e.nombre === 'π' ? Math.PI : datos[e.nombre];
    case 'raiz': return Math.sqrt(evaluar(e.dentro, datos));
    case 'cuadrado': return evaluar(e.dentro, datos) ** 2;
    case 'grupo': return evaluar(e.dentro, datos);
    case '+': return evaluar(e.izq, datos) + evaluar(e.der, datos);
    case '-': return evaluar(e.izq, datos) - evaluar(e.der, datos);
    case '*': return evaluar(e.izq, datos) * evaluar(e.der, datos);
    case '/': return evaluar(e.izq, datos) / evaluar(e.der, datos);
  }
}

function variablesDe(e: Expresion): string[] {
  if (e.tipo === 'numero') return [];
  if (e.tipo === 'variable') return e.nombre === 'π' ? [] : [e.nombre];
  return 'dentro' in e ? variablesDe(e.dentro) : [...variablesDe(e.izq), ...variablesDe(e.der)];
}

// Símbolo físico de cada variable objetivo del menú.
const simbolos: Record<string, string> = {
  Vatios: 'W', Potencia: 'W', Resistencia: 'R', Corriente: 'I', Voltaje: 'V', 'coseno de φ': 'cos(φ)',
  'Frecuencia Angular (ω)': 'ω', 'Reactancia Inductiva (XL)': 'XL', 'Reactancia Capacitiva (XC)': 'XC',
  'Impedancia (Z)': 'Z', KVAR: 'kVAR', KW: 'kW', KVA: 'kVA'
};

const r3 = Math.sqrt(3);
const modulos: { nombre: string; catalogo: EquationCatalog; circuitos: Magnitudes[] }[] = [
  { nombre: 'Monofásico', catalogo: monofasicoEquations,
    circuitos: [circuito(1, 120, 10, 0), circuito(1, 230, 52.9, 0), circuito(1, 13.7, 0.37, 0)] },
  { nombre: 'Trifásico', catalogo: trifasicoEquations,
    circuitos: [circuito(3, 220 / r3, 12.7, 0), circuito(3, 480 / r3, 7.3, 0), circuito(3, 13200 / r3, 151, 0)] },
  { nombre: 'AC coseno de φ', catalogo: acMonofasicoEquations,
    circuitos: [circuito(1, 100, 8, 6), circuito(1, 120, 3.3, -1.9), circuito(1, 277, 41, 87)] },
  { nombre: 'AC velocidad angular', catalogo: acVelocidadEquations,
    circuitos: [rlcSerie(3, 60, 0.05, 1e-4), rlcSerie(47, 50, 0.2, 1e-5), rlcSerie(0.8, 400, 1e-3, 4.7e-5)] },
  { nombre: 'AC trifásico', catalogo: acGeneralEquations,
    circuitos: [circuito(3, 220 / r3, 8, 6), circuito(3, 480 / r3, 3.1, -4.7), circuito(3, 4160 / r3, 21, 2.5)] }
];

function esperarIgual(valor: number, referencia: number, contexto: string): void {
  expect(Math.abs(valor - referencia) <= 1e-9 * Math.abs(referencia))
    .withContext(`${contexto}: ${valor} frente a ${referencia}`).toBeTrue();
}

for (const { nombre, catalogo, circuitos } of modulos) {
  describe(`Coherencia física: ${nombre}`, () => {
    for (const [menu, ecuaciones] of Object.entries(catalogo)) {
      const simbolo = simbolos[menu] ?? menu;
      ecuaciones.forEach(ecuacion => {
        it(`${ecuacion.formula}: cálculo y texto coinciden con tres circuitos`, () => {
          const { objetivo, expresion } = analizarFormula(ecuacion.formula);
          expect(objetivo).toBe(simbolo);
          expect(ecuacion.variables).withContext('autorreferencia').not.toContain(simbolo);
          expect([...new Set(variablesDe(expresion))].sort()).toEqual([...ecuacion.variables].sort());
          circuitos.forEach((magnitudes, i) => {
            const datos = Object.fromEntries(ecuacion.variables.map(v => [v, magnitudes[v]]));
            esperarIgual(ecuacion.compute(datos), magnitudes[simbolo], `cálculo, circuito ${i + 1}`);
            esperarIgual(evaluar(expresion, datos), magnitudes[simbolo], `texto, circuito ${i + 1}`);
          });
        });
      });
      it(`${menu}: no hay ecuaciones duplicadas`, () => {
        // Dos ecuaciones correctas con las mismas entradas son la misma relación.
        const entradas = ecuaciones.map(e => [...e.variables].sort().join('|'));
        expect(new Set(entradas).size).toBe(entradas.length);
      });
    }
  });
}

describe('Analizador de fórmulas', () => {
  it('convierte a LaTeX sin perder la estructura', () => {
    expect(formulaALatex('I = W / (V * sqrt(3))')).toBe('I = \\frac{\\mathrm{W}}{V \\cdot \\sqrt{3}}');
    expect(formulaALatex('W = (V * cos(φ))² / R')).toBe('\\mathrm{W} = \\frac{\\left(V \\cdot \\cos\\varphi\\right)^2}{R}');
    expect(formulaALatex('Z = sqrt(R² + (XL - XC)²)')).toBe('Z = \\sqrt{R^2 + \\left(X_L - X_C\\right)^2}');
    expect(formulaALatex('kVAR = 3 * I² * X / 1000')).toBe('\\mathrm{kVAR} = \\frac{3 \\cdot I^2 \\cdot X}{1000}');
  });

  it('KaTeX acepta todas las fórmulas del catálogo y de las páginas', () => {
    const catalogo = modulos.flatMap(m => Object.values(m.catalogo).flat()).map(e => formulaALatex(e.formula));
    for (const codigo of [...catalogo, ...TOOL_PAGES.map(t => t.latex)]) {
      expect(() => katex.renderToString(codigo, { throwOnError: true, strict: 'error' })).withContext(codigo).not.toThrow();
    }
  });

  it('rechaza textos que no entiende', () => {
    for (const texto of ['W', 'W = V *', 'W = (V * I', 'W = V # I', 'W = V I']) {
      expect(() => analizarFormula(texto)).withContext(texto).toThrowError();
    }
  });
});
