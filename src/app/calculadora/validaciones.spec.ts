import { Equation, EquationCatalog, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { ErrorDatos, calcularValidado, validarDatos } from './validaciones';

type Datos = Record<string, number>;

function resolver(catalogo: EquationCatalog, formula: string, datos: Datos): { valor: number } | ErrorDatos {
  const ecuacion = Object.values(catalogo).flat().find(e => e.formula === formula) as Equation;
  expect(ecuacion).withContext(formula).toBeDefined();
  return validarDatos(ecuacion.variables, datos, v => v) ?? calcularValidado(ecuacion, datos, v => v);
}

function esperarError(catalogo: EquationCatalog, formula: string, datos: Datos, variables: string[], texto: string): void {
  const r = resolver(catalogo, formula, datos);
  if ('valor' in r) { fail(`${formula} aceptó ${JSON.stringify(datos)} y dio ${r.valor}`); return; }
  expect([...r.variables].sort()).withContext(formula).toEqual([...variables].sort());
  expect(r.mensaje).toContain(texto);
}

function esperarValor(catalogo: EquationCatalog, formula: string, datos: Datos, valor: number, tolerancia: number): void {
  const r = resolver(catalogo, formula, datos);
  if ('mensaje' in r) { fail(`${formula}: ${r.mensaje}`); return; }
  expect(Math.abs(r.valor - valor)).withContext(`${formula} dio ${r.valor}`).toBeLessThanOrEqual(tolerancia);
}

describe('Validaciones: datos imposibles', () => {
  it('rechaza cos φ = 0 cuando hay resistencia o potencia activa', () => {
    esperarError(acMonofasicoEquations, 'P = (V * cos(φ))² / R', { V: 120, 'cos(φ)': 0, R: 10 }, ['cos(φ)', 'R'], 'R tendría que ser 0');
    esperarError(acMonofasicoEquations, 'I = V * cos(φ) / R', { V: 120, 'cos(φ)': 0, R: 10 }, ['cos(φ)', 'R'], 'R tendría que ser 0');
    esperarError(acGeneralEquations, 'S = P / cos(φ)', { P: 5, 'cos(φ)': 0 }, ['cos(φ)', 'P'], 'P tendría que ser 0');
  });

  it('rechaza R = 0 con cos φ mayor que cero o con tan φ', () => {
    esperarError(acMonofasicoEquations, 'V = (I * R) / cos(φ)', { I: 10, R: 0, 'cos(φ)': 0.8 }, ['R', 'cos(φ)'], 'cos(φ) tendría que ser 0');
    esperarError(acGeneralEquations, 'X = R * tan(φ)', { R: 0, 'tan(φ)': 1 }, ['R', 'tan(φ)'], '90°');
  });

  it('rechaza signos opuestos y un cero junto a un valor distinto de cero', () => {
    for (const tan of [-1, 0]) {
      esperarError(acGeneralEquations, 'P = Q / tan(φ)', { Q: 5, 'tan(φ)': tan }, ['Q', 'tan(φ)'], 'mismo signo');
    }
    esperarValor(acGeneralEquations, 'P = Q / tan(φ)', { Q: -5, 'tan(φ)': -1 }, 5, 1e-12);
  });

  it('nombra solo el dato en cero que causa la división por cero', () => {
    esperarError(acGeneralEquations, 'I = V / (sqrt(3) * Z)', { V: 220, Z: 0 }, ['Z'], 'Z no puede ser 0');
    esperarError(monofasicoEquations, 'I = P / V', { P: 0, V: 0 }, ['V'], 'V no puede ser 0');
    esperarError(acVelocidadEquations, 'XC = 1 / (2 * π * f * C)', { f: 0, C: 1e-6 }, ['f'], 'f no puede ser 0');
    esperarError(acVelocidadEquations, 'XC = 1 / (2 * π * f * C)', { f: 0, C: 0 }, ['f', 'C'], 'f y C no pueden');
  });

  it('nombra el dato negativo o fuera de rango', () => {
    esperarError(monofasicoEquations, 'I = V / R', { V: 120, R: -10 }, ['R'], 'R no puede tener un valor negativo');
    esperarError(acGeneralEquations, 'P = S * cos(φ)', { S: 1000, 'cos(φ)': 1.2 }, ['cos(φ)'], 'entre 0 y 1');
    esperarError(acGeneralEquations, 'X = Z * sen(φ)', { Z: 10, 'sen(φ)': -1.1 }, ['sen(φ)'], 'entre −1 y 1');
    esperarError(acMonofasicoEquations, 'cos(φ) = P / (V * I)', { P: 2000, V: 100, I: 10 }, ['P', 'V', 'I'], 'cos(φ) daría 2');
  });
});

describe('Validaciones: datos correctos que no se deben rechazar', () => {
  it('acepta una carga resistiva aunque el computador redondee cos φ por encima de 1', () => {
    expect(0.07 / (0.1 * 0.7)).toBeGreaterThan(1);
    esperarValor(acMonofasicoEquations, 'cos(φ) = P / (V * I)', { P: 0.07, V: 0.1, I: 0.7 }, 1, 0);
  });

  it('acepta todas las ecuaciones con cargas inductivas, capacitivas y resistivas', () => {
    const circuito = (fases: 1 | 3, R: number, X: number): Datos => {
      const Z = Math.sqrt(R * R + X * X), I = 10, P = fases * I * I * R, Q = fases * I * I * X, S = fases * I * I * Z;
      return { V: I * Z * Math.sqrt(fases), I, R, X, Z, P, Q, S,
        'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R };
    };
    const casos: [EquationCatalog, Datos][] = [
      [monofasicoEquations, circuito(1, 12.7, 0)], [trifasicoEquations, circuito(3, 12.7, 0)],
      ...[6, -6, 0].flatMap((X): [EquationCatalog, Datos][] => [[acMonofasicoEquations, circuito(1, 8, X)], [acGeneralEquations, circuito(3, 8, X)]])
    ];
    const sinSolucion = new Set<string>();
    for (const [catalogo, magnitudes] of casos) {
      for (const ecuacion of Object.values(catalogo).flat()) {
        const datos = Object.fromEntries(ecuacion.variables.map(v => [v, magnitudes[v]]));
        if (magnitudes['X'] === 0 && Number.isNaN(ecuacion.compute(datos))) {
          // Con X = 0 hay despejes imposibles, como P = Q / tan φ: son 0/0 y deben rechazarse.
          sinSolucion.add(ecuacion.formula);
          expect('mensaje' in resolver(catalogo, ecuacion.formula, datos)).withContext(ecuacion.formula).toBeTrue();
          continue;
        }
        const r = resolver(catalogo, ecuacion.formula, datos);
        expect('valor' in r).withContext(`${ecuacion.formula} ${JSON.stringify(r)}`).toBeTrue();
      }
    }
    expect([...sinSolucion].sort()).toEqual(['I = Q / (V * sen(φ))', 'I = Q / (sqrt(3) * V * sen(φ))', 'I = sqrt(Q / (3 * X))', 'I = sqrt(Q / X)', 'P = Q / tan(φ)', 'R = X / tan(φ)', 'Z = X / sen(φ)']);
  });
});

describe('Validaciones: fórmulas trifásicas con impedancia', () => {
  const rechaza = (formula: string, datos: Datos, variables: string[], texto: string) => esperarError(acGeneralEquations, formula, datos, variables, texto);

  it('rechaza una parte mayor que el total', () => {
    rechaza('X = sqrt(Z² - R²)', { Z: 5, R: 8 }, ['R', 'Z'], 'R no puede ser mayor que Z');
    rechaza('Q = sqrt(S² - P²)', { S: 1000, P: 1200 }, ['P', 'S'], 'P no puede ser mayor que S');
    rechaza('P = sqrt(S² - Q²)', { S: 1000, Q: -1200 }, ['Q', 'S'], 'Q no puede ser mayor que S');
    rechaza('tan(φ) = sqrt(S² - P²) / P', { S: 1000, P: 1200 }, ['P', 'S'], 'P no puede ser mayor que S');
  });

  it('rechaza signos opuestos, ángulos imposibles y factores mayores que 1', () => {
    rechaza('I = sqrt(Q / (3 * X))', { Q: 1800, X: -6 }, ['Q', 'X'], 'mismo signo');
    rechaza('Z = X / sen(φ)', { X: 6, 'sen(φ)': -0.6 }, ['X', 'sen(φ)'], 'mismo signo');
    rechaza('Z = R / cos(φ)', { R: 8, 'cos(φ)': 0 }, ['R', 'cos(φ)'], 'solo reactiva');
    rechaza('cos(φ) = P / (sqrt(3) * V * I)', { P: 5000, V: 220, I: 10 }, ['P', 'V', 'I'], 'no puede pasar de 1');
    rechaza('sen(φ) = Q / (sqrt(3) * V * I)', { Q: -5000, V: 220, I: 10 }, ['Q', 'V', 'I'], 'no puede pasar de 1');
  });

  it('rechaza potencia con V, I, Z o R en cero', () => {
    rechaza('R = V² * P / (P² + Q²)', { V: 0, P: 2400, Q: 1800 }, ['V', 'P'], 'con V = 0');
    rechaza('V = sqrt(P * Z / cos(φ))', { P: 2400, Z: 0, 'cos(φ)': 0.8 }, ['Z', 'P'], 'con Z = 0');
    rechaza('Z = S / (3 * I²)', { S: 3000, I: 0 }, ['I', 'S'], 'con I = 0');
    rechaza('X = V² * Q / (P² + Q²)', { V: 220, P: 0, Q: 0 }, ['P', 'Q'], 'división por cero');
    esperarError(monofasicoEquations, 'V = sqrt(P * R)', { P: 1000, R: 0 }, ['R', 'P'], 'con R = 0');
  });
});

describe('Validaciones: fórmulas monofásicas con impedancia', () => {
  const rechaza = (formula: string, datos: Datos, variables: string[], texto: string) => esperarError(acMonofasicoEquations, formula, datos, variables, texto);

  it('aplica las mismas reglas que en trifásico', () => {
    rechaza('X = sqrt(Z² - R²)', { Z: 5, R: 8 }, ['R', 'Z'], 'R no puede ser mayor que Z');
    rechaza('Q = sqrt(S² - P²)', { S: 1000, P: 1200 }, ['P', 'S'], 'P no puede ser mayor que S');
    rechaza('P = sqrt(S² - Q²)', { S: 1000, Q: -1200 }, ['Q', 'S'], 'Q no puede ser mayor que S');
    rechaza('I = sqrt(Q / X)', { Q: 600, X: -6 }, ['Q', 'X'], 'mismo signo');
    rechaza('Z = R / cos(φ)', { R: 8, 'cos(φ)': 0 }, ['R', 'cos(φ)'], 'solo reactiva');
    rechaza('sen(φ) = Q / (V * I)', { Q: -1200, V: 100, I: 10 }, ['Q', 'V', 'I'], 'no puede pasar de 1');
    rechaza('Z = S / I²', { S: 1000, I: 0 }, ['I', 'S'], 'con I = 0');
    rechaza('I = V / Z', { V: 120, Z: 0 }, ['Z'], 'Z no puede ser 0');
    rechaza('tan(φ) = sen(φ) / cos(φ)', { 'sen(φ)': 0.9, 'cos(φ)': 0.8 }, ['sen(φ)', 'cos(φ)'], 'mismo ángulo');
  });
});

describe('Validaciones: reactancia', () => {
  const rechaza = (formula: string, datos: Datos, variables: string[], texto: string) => esperarError(acVelocidadEquations, formula, datos, variables, texto);

  it('nombra el dato en cero que impide despejar', () => {
    rechaza('L = XL / (2 * π * f)', { XL: 10, f: 0 }, ['f'], 'f no puede ser 0');
    rechaza('C = 1 / (ω * XC)', { 'ω': 377, XC: 0 }, ['XC'], 'XC no puede ser 0');
    rechaza('f = XL / (2 * π * L)', { XL: 0, L: 0 }, ['L'], 'L no puede ser 0');
    rechaza('X = 2 * π * f * L - 1 / (2 * π * f * C)', { f: 60, L: 0.01, C: 0 }, ['C'], 'C no puede ser 0');
  });

  it('rechaza valores negativos, reactancias imposibles y R mayor que Z', () => {
    rechaza('XL = 2 * π * f * L', { f: -60, L: 0.01 }, ['f'], 'f no puede tener un valor negativo');
    rechaza('X = XL - XC', { XL: -5, XC: 2 }, ['XL'], 'XL no puede tener un valor negativo');
    rechaza('XL = X + XC', { X: -9, XC: 5 }, ['X', 'XC'], 'XL daría un valor negativo');
    rechaza('XC = XL - X', { XL: 5, X: 9 }, ['XL', 'X'], 'XC daría un valor negativo');
    rechaza('X = sqrt(Z² - R²)', { Z: 5, R: 8 }, ['R', 'Z'], 'R no puede ser mayor que Z');
  });

  it('acepta la resonancia y la X negativa de una carga capacitiva', () => {
    esperarValor(acVelocidadEquations, 'X = XL - XC', { XL: 20, XC: 20 }, 0, 0);
    esperarValor(acVelocidadEquations, 'XC = XL - X', { XL: 8, X: -12 }, 20, 0);
    esperarValor(acVelocidadEquations, 'X = ω * L - 1 / (ω * C)', { 'ω': 100, L: 0.08, C: 1 / 2000 }, -12, 1e-9);
  });
});

/*
 * Fuente externa: OpenStax, College Physics 2e, sección 23.12 «RLC Series AC Circuits»,
 * ejemplos 23.12 y 23.14. https://openstax.org/books/college-physics-2e/pages/23-12-rlc-series-ac-circuits
 * RLC serie a 60 Hz: R = 40,0 Ω, XL = 1,13 Ω, XC = 531 Ω, V = 120 V.
 * El libro obtiene Z = 531 Ω, I = 0,226 A, cos φ = 0,0753 y P = 2,04 W.
 */
describe('Validaciones: ejemplo resuelto de OpenStax', () => {
  it('acepta los datos del libro y llega a sus resultados', () => {
    esperarValor(acVelocidadEquations, 'Z = sqrt(R² + (XL - XC)²)', { R: 40, XL: 1.13, XC: 531 }, 531, 0.5);
    esperarValor(acMonofasicoEquations, 'P = V * I * cos(φ)', { V: 120, I: 0.226, 'cos(φ)': 0.0753 }, 2.04, 0.005);
    esperarValor(acMonofasicoEquations, 'cos(φ) = P / (V * I)', { P: 2.04, V: 120, I: 0.226 }, 0.0753, 0.0001);
    esperarValor(acMonofasicoEquations, 'cos(φ) = R / Z', { R: 40, Z: 531 }, 0.0753, 0.0001);
  });

  it('rechaza los mismos datos si se intercambian R y Z o se anula cos φ', () => {
    esperarError(acGeneralEquations, 'cos(φ) = R / Z', { R: 531, Z: 40 }, ['R', 'Z'], 'R no puede ser mayor que Z');
    esperarError(acMonofasicoEquations, 'I = V * cos(φ) / R', { V: 120, 'cos(φ)': 0, R: 40 }, ['cos(φ)', 'R'], 'solo reactiva');
  });
});
