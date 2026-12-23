import { EquationCatalog, formulaAplicada, formulaDeLista, aplicarCarga, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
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
  const P = fases * I * I * R;
  const Q = fases * I * I * X;
  const S = fases * vFase * I;
  return {
    V: fases === 3 ? vFase * Math.sqrt(3) : vFase, I, R, X, Z, P, Q, S,
    'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R
  };
}

function rlcSerie(R: number, f: number, L: number, C: number): Magnitudes {
  const w = 2 * Math.PI * f;
  const XL = w * L;
  const XC = 1 / (w * C);
  return { R, f, L, C, 'ω': w, XL, XC, X: XL - XC, Z: Math.sqrt(R * R + (XL - XC) * (XL - XC)) };
}

function evaluar(e: Expresion, datos: Magnitudes): number {
  switch (e.tipo) {
    case 'numero': return e.valor;
    case 'variable': return e.nombre === 'π' ? Math.PI : datos[e.nombre];
    case 'raiz': return Math.sqrt(evaluar(e.dentro, datos));
    case 'cuadrado': return evaluar(e.dentro, datos) ** 2;
    case 'grupo': return evaluar(e.dentro, datos);
    case 'signo': return -evaluar(e.dentro, datos);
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

const r3 = Math.sqrt(3);
const modulos: { nombre: string; catalogo: EquationCatalog; circuitos: Magnitudes[] }[] = [
  { nombre: 'Monofásico', catalogo: monofasicoEquations,
    circuitos: [circuito(1, 120, 10, 0), circuito(1, 230, 52.9, 0), circuito(1, 13.7, 0.37, 0)] },
  { nombre: 'Trifásico', catalogo: trifasicoEquations,
    circuitos: [circuito(3, 220 / r3, 12.7, 0), circuito(3, 480 / r3, 7.3, 0), circuito(3, 13200 / r3, 151, 0)] },
  { nombre: 'AC monofásico', catalogo: acMonofasicoEquations,
    circuitos: [circuito(1, 100, 8, 6), circuito(1, 120, 3.3, -1.9), circuito(1, 277, 41, 87)] },
  { nombre: 'AC reactancia', catalogo: acVelocidadEquations,
    circuitos: [rlcSerie(3, 60, 0.05, 1e-4), rlcSerie(47, 50, 0.2, 1e-5), rlcSerie(0.8, 400, 1e-3, 4.7e-5), rlcSerie(12, 60, 0.3, 1e-4)] },
  { nombre: 'AC trifásico', catalogo: acGeneralEquations,
    circuitos: [circuito(3, 220 / r3, 8, 6), circuito(3, 480 / r3, 3.1, -4.7), circuito(3, 4160 / r3, 21, 2.5)] }
];

function esperarIgual(valor: number, referencia: number, contexto: string): void {
  expect(Math.abs(valor - referencia) <= 1e-9 * Math.abs(referencia))
    .withContext(`${contexto}: ${valor} frente a ${referencia}`).toBeTrue();
}

for (const { nombre, catalogo, circuitos } of modulos) {
  describe(`Coherencia física: ${nombre}`, () => {
    for (const [simbolo, ecuaciones] of Object.entries(catalogo)) {
      ecuaciones.forEach(ecuacion => {
        it(`${ecuacion.formula}: cálculo y texto coinciden con todos los circuitos`, () => {
          const { objetivo, expresion } = analizarFormula(ecuacion.formula);
          expect(objetivo).toBe(simbolo);
          expect(ecuacion.variables).withContext('autorreferencia').not.toContain(simbolo);
          expect([...new Set(variablesDe(expresion))].sort()).toEqual([...ecuacion.variables].sort());
          circuitos.forEach((magnitudes, i) => {
            const datos = Object.fromEntries(ecuacion.variables.map(v => [v, magnitudes[v]]));
            const carga = magnitudes['X'] < 0 ? 'capacitiva' : 'inductiva';
            esperarIgual(aplicarCarga(ecuacion, ecuacion.compute(datos), carga), magnitudes[simbolo], `cálculo, circuito ${i + 1}`);
            esperarIgual(aplicarCarga(ecuacion, evaluar(expresion, datos), carga), magnitudes[simbolo], `texto, circuito ${i + 1}`);
          });
        });
      });
      it(`${simbolo}: no hay ecuaciones duplicadas`, () => {
        // Dos ecuaciones correctas con las mismas entradas son la misma relación.
        const entradas = ecuaciones.map(e => [...e.variables].sort().join('|'));
        expect(new Set(entradas).size).toBe(entradas.length);
      });
    }
  });
}

describe('Analizador de fórmulas', () => {
  it('convierte a LaTeX sin perder la estructura', () => {
    expect(formulaALatex('I = P / (V * sqrt(3))')).toBe('I = \\frac{P}{V \\cdot \\sqrt{3}}');
    expect(formulaALatex('P = (V * cos(φ))² / R')).toBe('P = \\frac{\\left(V \\cdot \\cos\\varphi\\right)^2}{R}');
    expect(formulaALatex('Z = sqrt(R² + (XL - XC)²)')).toBe('Z = \\sqrt{R^2 + \\left(X_L - X_C\\right)^2}');
    expect(formulaALatex('sen(φ) = sqrt(1 - cos²(φ))')).toBe('\\operatorname{sen}\\varphi = \\sqrt{1 - \\cos^2\\varphi}');
    expect(formulaALatex('Q = 3 * I² * X')).toBe('Q = 3 \\cdot I^2 \\cdot X');
  });

  it('KaTeX acepta todas las fórmulas del catálogo y de las páginas', () => {
    const catalogo = modulos.flatMap(m => Object.values(m.catalogo).flat()).map(e => formulaALatex(e.formula));
    for (const codigo of [...catalogo, ...TOOL_PAGES.map(t => t.latex)]) {
      expect(() => katex.renderToString(codigo, { throwOnError: true, strict: 'error' })).withContext(codigo).not.toThrow();
    }
  });

  it('escribe compactas las fórmulas con π u ω y no deja un + o un − al final de la línea', () => {
    expect(formulaALatex('C = 1 / (2 * π * f * XC)')).toBe('C = \\frac{1}{2 \\pi f X_C}');
    expect(formulaALatex('X = 2 * π * f * L - 1 / (2 * π * f * C)')).toBe('X = 2 \\pi f L \\allowbreak - \\nobreak \\frac{1}{2 \\pi f C}');
    for (const formula of ['X = 2 * π * f * L - 1 / (2 * π * f * C)', 'X = ω * L - 1 / (ω * C)', 'XL = X + XC']) {
      // KaTeX solo puede cortar entre un bloque katex-base y el siguiente.
      const caja = document.createElement('div');
      caja.innerHTML = katex.renderToString(formulaALatex(formula), { output: 'html' });
      const bloques = Array.from(caja.querySelectorAll('.katex-base')).map(b => b.textContent!.trim());
      expect(bloques.length).withContext(formula).toBeGreaterThan(1);
      for (const bloque of bloques) expect(bloque).withContext(formula).not.toMatch(/[+−-]$/);
    }
  });

  it('la lista muestra ± solo en las fórmulas que toman el signo del tipo de carga', () => {
    expect(formulaALatex('X = ±sqrt(Z² - R²)')).toBe('X = \\pm\\sqrt{Z^2 - R^2}');
    for (const { catalogo } of modulos) {
      for (const ecuacion of Object.values(catalogo).flat()) {
        expect(formulaDeLista(ecuacion).includes(' = ±')).withContext(ecuacion.formula).toBe(!!ecuacion.signoPorCarga);
        expect(() => katex.renderToString(formulaALatex(formulaDeLista(ecuacion)), { throwOnError: true, strict: 'error' })).not.toThrow();
      }
    }
  });

  it('la fórmula capacitiva lleva el signo menos y da el mismo valor que el cálculo', () => {
    expect(formulaALatex('Q = -sqrt(S² - P²)')).toBe('Q = -\\sqrt{S^2 - P^2}');
    expect(formulaALatex('tan(φ) = -sqrt(S² - P²) / P')).toBe('\\tan\\varphi = -\\frac{\\sqrt{S^2 - P^2}}{P}');
    for (const [catalogo, datos] of [[acGeneralEquations, circuito(3, 480 / r3, 3.1, -4.7)], [acMonofasicoEquations, circuito(1, 120, 3.3, -1.9)], [acVelocidadEquations, rlcSerie(47, 50, 0.2, 1e-5)]] as const) {
      const conSigno = Object.values(catalogo).flat().filter(e => e.signoPorCarga);
      expect(conSigno.length).toBe(catalogo === acVelocidadEquations ? 1 : 4);
      for (const ecuacion of conSigno) {
        expect(formulaAplicada(ecuacion, 'inductiva')).toBe(ecuacion.formula);
        const { objetivo, expresion } = analizarFormula(formulaAplicada(ecuacion, 'capacitiva'));
        esperarIgual(evaluar(expresion, datos), datos[objetivo], ecuacion.formula);
        expect(() => katex.renderToString(formulaALatex(formulaAplicada(ecuacion, 'capacitiva')), { throwOnError: true, strict: 'error' })).not.toThrow();
      }
    }
  });

  it('rechaza textos que no entiende', () => {
    for (const texto of ['P', 'P = V *', 'P = (V * I', 'P = V # I', 'P = V I']) {
      expect(() => analizarFormula(texto)).withContext(texto).toThrowError();
    }
  });
});
