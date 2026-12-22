import { EquationCatalog, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acGeneralEquations, acVelocidadEquations } from './equations';

// Oráculos independientes: circuitos resueltos por ley de Ohm y triángulo 3-4-5.
function verify(name: string, catalog: EquationCatalog, inputs: Record<string, number>, expected: Record<string, number>): void {
  describe(name, () => {
    for (const [target, equations] of Object.entries(catalog)) {
      equations.forEach(equation => {
        it(equation.formula, () => {
          const required = Object.fromEntries(equation.variables.map(v => [v, inputs[v]]));
          expect(Object.values(required).every(Number.isFinite)).toBeTrue();
          expect(equation.compute(required)).toBeCloseTo(expected[target], 8);
        });
      });
    }
  });
}

verify('Monofásico resistivo: 120 V, 10 Ω', monofasicoEquations,
  { V: 120, I: 12, R: 10, P: 1440 },
  { P: 1440, I: 12, R: 10, V: 120 });
verify('Estrella resistiva: 100 V por fase, 10 Ω por fase', trifasicoEquations,
  { V: 100 * Math.sqrt(3), I: 10, R: 10, P: 3000 },
  { P: 3000, I: 10, R: 10, V: 100 * Math.sqrt(3) });
verify('AC monofásico: R=8 Ω, X=6 Ω, Z=10 Ω, V=100 V', acMonofasicoEquations,
  { V: 100, I: 10, R: 8, P: 800, S: 1000, 'cos(φ)': 0.8 },
  { P: 800, S: 1000, I: 10, R: 8, V: 100, 'cos(φ)': 0.8 });

for (const sign of [1, -1]) {
  for (const scale of [1, 2]) {
    const current = 10 * scale;
    const powerScale = scale ** 2;
    verify(`AC estrella ${sign > 0 ? 'inductiva' : 'capacitiva'}, I=${current} A`, acGeneralEquations,
      { V: 100 * Math.sqrt(3) * scale, I: current, R: 8, X: sign * 6, Z: 10,
        P: 2400 * powerScale, Q: sign * 1800 * powerScale, S: 3000 * powerScale,
        P_kW: 2.4 * powerScale, Q_kVAr: sign * 1.8 * powerScale, S_kVA: 3 * powerScale,
        'cos(φ)': 0.8, 'sen(φ)': sign * 0.6, 'tan(φ)': sign * 0.75 },
      { Q_kVAr: sign * 1.8 * powerScale, P_kW: 2.4 * powerScale, S_kVA: 3 * powerScale,
        X: sign * 6, I: current, V: 100 * Math.sqrt(3) * scale, R: 8, P: 2400 * powerScale,
        'tan(φ)': sign * 0.75, 'cos(φ)': 0.8, 'sen(φ)': sign * 0.6 });
  }
}

verify('RLC serie: f=50 Hz, L=0.1 H, C=100 µF', acVelocidadEquations,
  { f: 50, 'ω': 314.1592653589793, L: 0.1, C: 0.0001, R: 3, XL: 9, XC: 5 },
  { 'ω': 314.1592653589793, 'XL': 31.41592653589793,
    'XC': 31.83098861837907, 'Z': 5 });

describe('Límites físicos', () => {
  it('RLC en resonancia tiene módulo Z = R', () => {
    expect(acVelocidadEquations['Z'][0].compute({ R: 10, XL: 20, XC: 20 })).toBe(10);
  });
  it('una carga puramente reactiva tiene potencia activa cero', () => {
    expect(acGeneralEquations['P'][0].compute({ V: 400, I: 10, 'cos(φ)': 0 })).toBe(0);
  });
  it('una carga resistiva tiene potencia reactiva cero', () => {
    expect(acGeneralEquations['Q_kVAr'][2].compute({ I: 10, X: 0 })).toBe(0);
  });
});

/*
 * Fuente externa: Tony R. Kuphaldt, Lessons in Electric Circuits, vol. II (AC), capítulo 11
 * «Power Factor». https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_11.html
 * Carga inductiva a 120 V y 1,410 A: P = 119,365 W, Q = 119,998 VAr y S = 169,256 VA.
 */
describe('P, S y Q con el ejemplo de Kuphaldt', () => {
  const libro: Record<string, number> = { V: 120, I: 1.41, P: 119.365, Q: 119.998, S: 169.256 };
  const calcular = (catalogo: EquationCatalog, formula: string, datos: Record<string, number>) =>
    Object.values(catalogo).flat().find(e => e.formula === formula)!.compute(datos);

  it('S = V·I y cos φ = P/S dan los valores del libro', () => {
    expect(Math.abs(calcular(acMonofasicoEquations, 'S = V * I', libro) - libro['S'])).toBeLessThan(0.1);
    const cos = calcular(acMonofasicoEquations, 'cos(φ) = P / S', libro);
    expect(calcular(acMonofasicoEquations, 'P = S * cos(φ)', { S: libro['S'], 'cos(φ)': cos })).toBeCloseTo(libro['P'], 8);
    expect(cos).toBeCloseTo(0.705, 3);
  });

  it('P, S y Q forman el triángulo de potencias, también en kilounidades', () => {
    const kilo = { P_kW: libro['P'] / 1000, Q_kVAr: libro['Q'] / 1000 };
    expect(calcular(acGeneralEquations, 'S_kVA = sqrt(P_kW² + Q_kVAr²)', kilo) * 1000).toBeCloseTo(libro['S'], 2);
    expect(calcular(acGeneralEquations, 'tan(φ) = Q / P', libro)).toBeCloseTo(119.998 / 119.365, 8);
  });
});
