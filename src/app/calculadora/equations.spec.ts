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
  { V: 120, I: 12, R: 10, W: 1440 },
  { Vatios: 1440, Corriente: 12, Resistencia: 10, Voltaje: 120 });
verify('Estrella resistiva: 100 V por fase, 10 Ω por fase', trifasicoEquations,
  { V: 100 * Math.sqrt(3), I: 10, R: 10, W: 3000 },
  { Vatios: 3000, Corriente: 10, Resistencia: 10, Voltaje: 100 * Math.sqrt(3) });
verify('AC monofásico: R=8 Ω, X=6 Ω, Z=10 Ω, V=100 V', acMonofasicoEquations,
  { V: 100, I: 10, R: 8, W: 800, VA: 1000, 'cos(φ)': 0.8 },
  { Potencia: 800, VA: 1000, Corriente: 10, Resistencia: 8, Voltaje: 100, 'coseno de φ': 0.8 });

for (const sign of [1, -1]) {
  for (const scale of [1, 2]) {
    const current = 10 * scale;
    const powerScale = scale ** 2;
    verify(`AC estrella ${sign > 0 ? 'inductiva' : 'capacitiva'}, I=${current} A`, acGeneralEquations,
      { V: 100 * Math.sqrt(3) * scale, I: current, R: 8, X: sign * 6, Z: 10,
        W: 2400 * powerScale, VAR: sign * 1800 * powerScale, VA: 3000 * powerScale,
        kW: 2.4 * powerScale, kVAR: sign * 1.8 * powerScale, kVA: 3 * powerScale,
        'cos(φ)': 0.8, 'sen(φ)': sign * 0.6, 'tan(φ)': sign * 0.75 },
      { KVAR: sign * 1.8 * powerScale, KW: 2.4 * powerScale, KVA: 3 * powerScale,
        X: sign * 6, I: current, V: 100 * Math.sqrt(3) * scale, R: 8, W: 2400 * powerScale,
        'tan(φ)': sign * 0.75, 'cos(φ)': 0.8, 'sen(φ)': sign * 0.6 });
  }
}

verify('RLC serie: f=50 Hz, L=0.1 H, C=100 µF', acVelocidadEquations,
  { f: 50, 'ω': 314.1592653589793, L: 0.1, C: 0.0001, R: 3, XL: 9, XC: 5 },
  { 'Frecuencia Angular (ω)': 314.1592653589793, 'Reactancia Inductiva (XL)': 31.41592653589793,
    'Reactancia Capacitiva (XC)': 31.83098861837907, 'Impedancia (Z)': 5 });

describe('Límites físicos', () => {
  it('RLC en resonancia tiene módulo Z = R', () => {
    expect(acVelocidadEquations['Impedancia (Z)'][0].compute({ R: 10, XL: 20, XC: 20 })).toBe(10);
  });
  it('una carga puramente reactiva tiene potencia activa cero', () => {
    expect(acGeneralEquations['W'][0].compute({ V: 400, I: 10, 'cos(φ)': 0 })).toBe(0);
  });
  it('una carga resistiva tiene potencia reactiva cero', () => {
    expect(acGeneralEquations['KVAR'][2].compute({ I: 10, X: 0 })).toBe(0);
  });
});
