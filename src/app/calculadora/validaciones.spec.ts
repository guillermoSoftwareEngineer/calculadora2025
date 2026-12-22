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
    esperarError(acGeneralEquations, 'S_kVA = P_kW / cos(φ)', { P_kW: 5, 'cos(φ)': 0 }, ['cos(φ)', 'P_kW'], 'P tendría que ser 0');
  });

  it('rechaza R = 0 con cos φ mayor que cero o con tan φ', () => {
    esperarError(acMonofasicoEquations, 'V = (I * R) / cos(φ)', { I: 10, R: 0, 'cos(φ)': 0.8 }, ['R', 'cos(φ)'], 'cos(φ) tendría que ser 0');
    esperarError(acGeneralEquations, 'X = R * tan(φ)', { R: 0, 'tan(φ)': 1 }, ['R', 'tan(φ)'], '90°');
  });

  it('rechaza signos opuestos y un cero junto a un valor distinto de cero', () => {
    for (const tan of [-1, 0]) {
      esperarError(acGeneralEquations, 'P_kW = Q_kVAr / tan(φ)', { Q_kVAr: 5, 'tan(φ)': tan }, ['Q_kVAr', 'tan(φ)'], 'mismo signo');
    }
    esperarValor(acGeneralEquations, 'P_kW = Q_kVAr / tan(φ)', { Q_kVAr: -5, 'tan(φ)': -1 }, 5, 1e-12);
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
      return { V: I * Z * Math.sqrt(fases), I, R, X, Z, P, Q, S, P_kW: P / 1000, Q_kVAr: Q / 1000, S_kVA: S / 1000,
        'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R };
    };
    const casos: [EquationCatalog, Datos][] = [
      [monofasicoEquations, circuito(1, 12.7, 0)], [trifasicoEquations, circuito(3, 12.7, 0)],
      ...[6, -6, 0].flatMap((X): [EquationCatalog, Datos][] => [[acMonofasicoEquations, circuito(1, 8, X)], [acGeneralEquations, circuito(3, 8, X)]])
    ];
    for (const [catalogo, magnitudes] of casos) {
      for (const ecuacion of Object.values(catalogo).flat()) {
        // Con X = 0 no se puede despejar P desde Q y tan φ: es 0/0.
        if (magnitudes['X'] === 0 && ecuacion.formula === 'P_kW = Q_kVAr / tan(φ)') continue;
        const datos = Object.fromEntries(ecuacion.variables.map(v => [v, magnitudes[v]]));
        const r = resolver(catalogo, ecuacion.formula, datos);
        expect('valor' in r).withContext(`${ecuacion.formula} ${JSON.stringify(r)}`).toBeTrue();
      }
    }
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
    // cos φ = R/Z solo está en el módulo trifásico, pero la relación es la misma.
    esperarValor(acGeneralEquations, 'cos(φ) = R / Z', { R: 40, Z: 531 }, 0.0753, 0.0001);
  });

  it('rechaza los mismos datos si se intercambian R y Z o se anula cos φ', () => {
    esperarError(acGeneralEquations, 'cos(φ) = R / Z', { R: 531, Z: 40 }, ['R', 'Z'], 'R no puede ser mayor que Z');
    esperarError(acMonofasicoEquations, 'I = V * cos(φ) / R', { V: 120, 'cos(φ)': 0, R: 40 }, ['cos(φ)', 'R'], 'solo reactiva');
  });
});
