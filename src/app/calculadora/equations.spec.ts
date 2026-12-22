import { EquationCatalog, TipoCarga, aplicarCarga, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acGeneralEquations, acVelocidadEquations } from './equations';
import { aUnidadBase, factorDe } from './variables';

// Oráculos independientes: circuitos resueltos por ley de Ohm y triángulo 3-4-5.
function verify(name: string, catalog: EquationCatalog, inputs: Record<string, number>, expected: Record<string, number>, carga: TipoCarga = 'inductiva'): void {
  describe(name, () => {
    for (const [target, equations] of Object.entries(catalog)) {
      equations.forEach(equation => {
        it(equation.formula, () => {
          const required = Object.fromEntries(equation.variables.map(v => [v, inputs[v]]));
          expect(Object.values(required).every(Number.isFinite)).toBeTrue();
          expect(aplicarCarga(equation, equation.compute(required), carga)).toBeCloseTo(expected[target], 8);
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
        'cos(φ)': 0.8, 'sen(φ)': sign * 0.6, 'tan(φ)': sign * 0.75 },
      { Q: sign * 1800 * powerScale, P: 2400 * powerScale, S: 3000 * powerScale,
        X: sign * 6, I: current, V: 100 * Math.sqrt(3) * scale, R: 8, Z: 10,
        'tan(φ)': sign * 0.75, 'cos(φ)': 0.8, 'sen(φ)': sign * 0.6 }, sign > 0 ? 'inductiva' : 'capacitiva');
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
    expect(acGeneralEquations['Q'][2].compute({ I: 10, X: 0 })).toBe(0);
  });
});

/*
 * Casos de las ecuaciones que existían en kW, kVA y kVAr antes de unificar P, S y Q. Son los mismos
 * datos y resultados en kilounidades, ahora con la conversión que usa la pantalla: las cuatro cargas
 * de este archivo (inductiva y capacitiva, 10 y 20 A) y los tres circuitos de coherencia-fisica.spec.ts.
 */
describe('Ecuaciones unificadas con las potencias en kW, kVA y kVAr', () => {
  const carga = (vFase: number, R: number, X: number): Record<string, number> => {
    const Z = Math.sqrt(R * R + X * X), I = vFase / Z, kilo = 3 * I * I / 1000;
    return { V: vFase * Math.sqrt(3), I, R, X, Z, P: kilo * R, Q: kilo * X, S: kilo * Z,
      'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R };
  };
  const cargas = [carga(100, 8, 6), carga(200, 8, 6), carga(100, 8, -6), carga(200, 8, -6),
    carga(220 / Math.sqrt(3), 8, 6), carga(480 / Math.sqrt(3), 3.1, -4.7), carga(4160 / Math.sqrt(3), 21, 2.5)];
  const unidades: Record<string, string> = { P: 'kW', S: 'kVA', Q: 'kVAr' };

  it('las cuatro primeras cargas son las de 2,4 kW, 3 kVA y ±1,8 kVAr, y su cuádruple', () => {
    const redondear = (c: Record<string, number>) => ['P', 'S', 'Q'].map(v => Number(c[v].toPrecision(12)));
    expect(cargas.slice(0, 4).map(redondear)).toEqual([[2.4, 3, 1.8], [9.6, 12, 7.2], [2.4, 3, -1.8], [9.6, 12, -7.2]]);
  });

  for (const [antes, ahora] of [
    ['kW = kVA * cos(φ)', 'P = S * cos(φ)'], ['kW = kVAr / tan(φ)', 'P = Q / tan(φ)'],
    ['kW = 3 * I² * R / 1000', 'P = 3 * I² * R'], ['kW = sqrt(3) * V * I * cos(φ) / 1000', 'P = sqrt(3) * V * I * cos(φ)'],
    ['kVA = kW / cos(φ)', 'S = P / cos(φ)'], ['kVA = sqrt(kW² + kVAr²)', 'S = sqrt(P² + Q²)'],
    ['kVA = 3 * I² * Z / 1000', 'S = 3 * I² * Z'], ['kVA = sqrt(3) * V * I / 1000', 'S = sqrt(3) * V * I'],
    ['kVAr = kVA * sen(φ)', 'Q = S * sen(φ)'], ['kVAr = kW * tan(φ)', 'Q = P * tan(φ)'],
    ['kVAr = 3 * I² * X / 1000', 'Q = 3 * I² * X'], ['kVAr = sqrt(3) * V * I * sen(φ) / 1000', 'Q = sqrt(3) * V * I * sen(φ)'],
    ['I = 1000 * kVA / (sqrt(3) * V)', 'I = S / (sqrt(3) * V)'], ['V = 1000 * kVA / (sqrt(3) * I)', 'V = S / (sqrt(3) * I)']
  ]) {
    it(`${antes} → ${ahora}`, () => {
      const objetivo = ahora.split(' = ')[0];
      const ecuacion = acGeneralEquations[objetivo].find(e => e.formula === ahora)!;
      for (const c of cargas) {
        const datos = Object.fromEntries(ecuacion.variables.map(v => [v, c[v]]));
        const valor = ecuacion.compute(aUnidadBase(datos, unidades)) / factorDe(unidades[objetivo] ?? '');
        expect(Math.abs(valor - c[objetivo])).withContext(`${valor} frente a ${c[objetivo]}`).toBeLessThanOrEqual(1e-9 * Math.abs(c[objetivo]));
      }
    });
  }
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

  it('P, S y Q forman el triángulo de potencias', () => {
    expect(calcular(acGeneralEquations, 'S = sqrt(P² + Q²)', libro)).toBeCloseTo(libro['S'], 2);
    expect(calcular(acGeneralEquations, 'tan(φ) = Q / P', libro)).toBeCloseTo(119.998 / 119.365, 8);
  });
});

describe('Lámina 2: trifásico con impedancia', () => {
  // Datos de cada una de las 53 fórmulas de src/assets/laminas/formulas-electricas-2.svg, en su orden.
  const lamina: Record<string, string[]> = {
    V: ['I Z', 'S I', 'P I cos(φ)', 'I R cos(φ)', 'P Z cos(φ)'],
    I: ['V Z', 'S V', 'P V cos(φ)', 'P R', 'Q X'],
    Z: ['V I', 'R X', 'R cos(φ)', 'X sen(φ)', 'S I'],
    R: ['Z cos(φ)', 'Z X', 'X tan(φ)', 'P I', 'V P Q'],
    X: ['Z sen(φ)', 'Z R', 'R tan(φ)', 'Q I', 'V Q P'],
    P: ['V I cos(φ)', 'I R', 'S cos(φ)', 'S Q', 'V cos(φ) Z'],
    S: ['V I', 'I Z', 'V Z', 'P Q', 'P cos(φ)'],
    Q: ['V I sen(φ)', 'I X', 'S sen(φ)', 'S P', 'P tan(φ)'],
    'cos(φ)': ['P S', 'R Z', 'P V I', 'tan(φ)', 'sen(φ)'],
    'sen(φ)': ['Q S', 'X Z', 'Q V I', 'cos(φ)'],
    'tan(φ)': ['Q P', 'X R', 'sen(φ) cos(φ)', 'S P']
  };

  it('AC trifásico incluye las 53 fórmulas', () => {
    expect(Object.values(lamina).flat().length).toBe(53);
    const clave = (variables: string[]) => [...variables].sort().join(' ');
    for (const [objetivo, formulas] of Object.entries(lamina)) {
      const disponibles = acGeneralEquations[objetivo].map(e => clave(e.variables));
      for (const datos of formulas) expect(disponibles).withContext(objetivo).toContain(clave(datos.split(' ')));
    }
  });
});

/*
 * Fuente externa: James M. Fiore, AC Electrical Circuit Analysis: A Practical Approach, sección 9.4,
 * ejemplo 9.4.1. https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/AC_Electrical_Circuit_Analysis%3A_A_Practical_Approach_(Fiore)/09%3A_Polyphase_Power/9.4%3A_Power_Factor_Correction
 * Carga inductiva en TRIÁNGULO de 100 Ω y 37,7 Ω por fase (Z = 106,9 Ω) a 207,8 V de línea.
 * El libro obtiene cos φ = 0,9357, S = 1212 VA, P = 1134 W y Q = 427,6 VAr.
 */
describe('Fórmulas con impedancia y el ejemplo de Fiore', () => {
  const calcular = (formula: string, datos: Record<string, number>) => {
    const e = acGeneralEquations[formula.split(' = ')[0]].find(x => x.formula === formula)!;
    return e.compute(Object.fromEntries(e.variables.map(v => [v, datos[v]])));
  };
  const cerca = (valor: number, libro: number) => expect(Math.abs(valor / libro - 1)).withContext(`${valor} frente a ${libro}`).toBeLessThan(0.002);
  // Z_Δ = 3·Z_Y: la misma carga en estrella tiene la tercera parte por fase.
  const estrella: Record<string, number> = { V: 207.8, R: 100 / 3, X: 37.7 / 3, Z: 106.9 / 3, 'cos(φ)': 0.9357, S: 1212, P: 1134, Q: 427.6 };

  it('llega a los valores del libro al dividir entre 3 la impedancia en triángulo', () => {
    cerca(calcular('Z = sqrt(R² + X²)', estrella), 106.9 / 3);
    cerca(calcular('S = V² / Z', estrella), 1212);
    cerca(calcular('P = V² * cos(φ) / Z', estrella), 1134);
    cerca(calcular('Q = sqrt(S² - P²)', estrella), 427.6);
    cerca(calcular('R = V² * P / (P² + Q²)', estrella), 100 / 3);
    cerca(calcular('X = V² * Q / (P² + Q²)', estrella), 37.7 / 3);
  });

  it('sin esa división el resultado sería tres veces menor', () => {
    cerca(calcular('S = V² / Z', { V: 207.8, Z: 106.9 }), 1212 / 3);
  });
});
