import { ResultadoBusqueda, buscarPorDatos, pideCarga } from './busqueda';
import { EquationCatalog, TipoCarga, acGeneralEquations, acMonofasicoEquations, acVelocidadEquations, monofasicoEquations, trifasicoEquations } from './equations';
import { validarDatos } from './validaciones';

type Datos = Record<string, number>;
const buscar = (catalogo: EquationCatalog, datos: Datos, carga: TipoCarga = 'inductiva') => buscarPorDatos(catalogo, datos, carga, v => v);
const valores = (r: ResultadoBusqueda): Datos => Object.fromEntries(r.hallazgos.map(h => [h.variable, h.valor]));

/** Circuito resuelto con la ley de Ohm por fase, sin usar el catálogo. */
function circuito(fases: 1 | 3, vFase: number, R: number, X: number): Datos {
  const Z = Math.sqrt(R * R + X * X), I = vFase / Z, k = fases * I * I;
  return { V: vFase * Math.sqrt(fases), I, R, X, Z, P: k * R, Q: k * X, S: k * Z, 'cos(φ)': R / Z, 'sen(φ)': X / Z, 'tan(φ)': X / R };
}
function rlc(R: number, f: number, L: number, C: number): Datos {
  const w = 2 * Math.PI * f, XL = w * L, XC = 1 / (w * C);
  return { R, f, L, C, 'ω': w, XL, XC, X: XL - XC, Z: Math.sqrt(R * R + (XL - XC) ** 2) };
}
const solo = (datos: Datos, nombres: string[]): Datos => Object.fromEntries(nombres.map(v => [v, datos[v]]));
function combinaciones(nombres: string[], hasta: number): string[][] {
  return nombres.reduce<string[][]>((todas, v) => [...todas, ...todas.filter(c => c.length < hasta).map(c => [...c, v])], [[]]).filter(c => c.length);
}

const casos: { nombre: string; catalogo: EquationCatalog; circuitos: Datos[] }[] = [
  { nombre: 'Monofásico', catalogo: monofasicoEquations, circuitos: [solo(circuito(1, 120, 12.7, 0), ['V', 'I', 'R', 'P'])] },
  { nombre: 'Trifásico', catalogo: trifasicoEquations, circuitos: [solo(circuito(3, 127, 12.7, 0), ['V', 'I', 'R', 'P'])] },
  { nombre: 'AC monofásico', catalogo: acMonofasicoEquations, circuitos: [circuito(1, 120, 8.3, 6.1), circuito(1, 277, 41, -87), circuito(1, 230, 21, 2.5)] },
  { nombre: 'AC trifásico', catalogo: acGeneralEquations, circuitos: [circuito(3, 127, 8.3, 6.1), circuito(3, 277, 3.1, -4.7), circuito(3, 2400, 21, 2.5)] },
  { nombre: 'AC reactancia', catalogo: acVelocidadEquations, circuitos: [rlc(47, 50, 0.2, 1e-5), rlc(12, 60, 0.3, 1e-4)] }
];

describe('Buscar por datos: todas las combinaciones', () => {
  for (const { nombre, catalogo, circuitos } of casos) {
    it(`${nombre}: cada resultado es el del circuito, sale en un paso y no hay choques`, () => {
      let encontrados = 0;
      for (const real of circuitos) {
        const carga = real['X'] < 0 ? 'capacitiva' : 'inductiva';
        for (const conocidas of combinaciones(Object.keys(real), 4)) {
          const r = buscar(catalogo, solo(real, conocidas), carga);
          const lugar = conocidas.join(', ');
          if (r.choques.length) fail(`${lugar}: ${JSON.stringify(r.choques)}`);
          // Aparecen exactamente las variables con alguna fórmula cuyas entradas son todas datos.
          const esperadas = Object.keys(catalogo).filter(v => !conocidas.includes(v) && catalogo[v].some(e => e.variables.every(x => conocidas.includes(x))));
          expect(r.hallazgos.map(h => h.variable)).withContext(lugar).toEqual(esperadas);
          for (const h of r.hallazgos) {
            encontrados++;
            if (Math.abs(h.valor - real[h.variable]) > 1e-9 * Math.abs(real[h.variable])) fail(`${lugar}: ${h.formula} dio ${h.valor} y es ${real[h.variable]}`);
          }
        }
      }
      expect(encontrados).toBeGreaterThan(10);
    });

    it(`${nombre}: redondear los datos a tres cifras no produce choques falsos`, () => {
      for (const real of circuitos) {
        const redondo = Object.fromEntries(Object.entries(real).map(([v, x]) => [v, Number(x.toPrecision(3))]));
        for (const conocidas of combinaciones(Object.keys(real), 4)) {
          const datos = solo(redondo, conocidas);
          expect(validarDatos(conocidas, datos, v => v)).withContext(conocidas.join(', ')).toBeNull();
          const { choques } = buscar(catalogo, datos, real['X'] < 0 ? 'capacitiva' : 'inductiva');
          if (choques.length) fail(`${conocidas.join(', ')}: ${JSON.stringify(choques)}`);
        }
      }
    });
  }
});

describe('Buscar por datos: datos que chocan', () => {
  it('dice qué fórmulas dan valores distintos y no elige uno', () => {
    const r = buscar(monofasicoEquations, { V: 120, I: 10, R: 20 });
    const p = r.choques.find(c => c.variable === 'P')!;
    expect(p.valores).toEqual([{ formula: 'P = V² / R', valor: 720 }, { formula: 'P = I² * R', valor: 2000 }, { formula: 'P = V * I', valor: 1200 }]);
    expect(r.hallazgos).toEqual([]);
  });

  it('avisa una sola vez si un dato contradice a los otros', () => {
    const { choques, hallazgos } = buscar(acMonofasicoEquations, { P: 800, S: 1000, 'cos(φ)': 0.5 });
    const deDatos = choques.filter(c => c.escrito !== undefined);
    expect(deDatos).toEqual([{ variable: 'P', escrito: 800, valores: [{ formula: 'P = S * cos(φ)', valor: 500 }] }]);
    expect(hallazgos.map(h => h.variable)).toContain('Q');
  });

  it('un valor imposible, como cos φ = 2, es un choque y no un resultado', () => {
    const r = buscar(acMonofasicoEquations, { P: 2000, V: 100, I: 10 });
    expect(r.choques.length).toBe(1);
    expect(r.choques[0].variable).toBe('cos(φ)');
    expect(r.choques[0].mensaje).toContain('no puede pasar de 1');
    expect(r.hallazgos.map(h => h.variable)).not.toContain('cos(φ)');
  });

  it('admite un error pequeño y detecta uno del 5 % en cualquiera de los tres datos', () => {
    const real: Datos = { V: 120, I: 10, R: 12 };
    for (const v of Object.keys(real)) {
      expect(buscar(monofasicoEquations, { ...real, [v]: real[v] * 1.01 }).choques).withContext(v).toEqual([]);
      expect(buscar(monofasicoEquations, { ...real, [v]: real[v] * 1.05 }).choques.length).withContext(v).toBeGreaterThan(0);
    }
  });
});

describe('Buscar por datos: signo y límites', () => {
  it('pregunta el tipo de carga solo si ningún dato da el signo', () => {
    expect(pideCarga(acMonofasicoEquations, ['S', 'P'])).toBeTrue();
    expect(pideCarga(acMonofasicoEquations, ['S', 'P', 'X'])).toBeFalse();
    expect(pideCarga(acMonofasicoEquations, ['V', 'I'])).toBeFalse();
    expect(pideCarga(acVelocidadEquations, ['Z', 'R'])).toBeTrue();
    expect(pideCarga(acVelocidadEquations, ['Z', 'R', 'XL', 'XC'])).toBeFalse();
  });

  it('usa el tipo elegido, salvo que un dato tenga signo', () => {
    const elegida = buscar(acMonofasicoEquations, { S: 1000, P: 800 }, 'capacitiva');
    expect(valores(elegida)['Q']).toBeCloseTo(-600, 8);
    expect(elegida.hallazgos.find(h => h.variable === 'Q')!.formula).toBe('Q = -sqrt(S² - P²)');
    const conSigno = buscar(acMonofasicoEquations, { S: 1000, P: 800, X: -6 }, 'inductiva');
    expect(conSigno.carga).toBe('capacitiva');
    expect(valores(conSigno)['Q']).toBeCloseTo(-600, 8);
    expect(buscar(acVelocidadEquations, { Z: 13, R: 5, XL: 8, XC: 20 }).choques).toEqual([]);
  });

  it('no encadena: con V y R en AC monofásico no hay ningún resultado', () => {
    expect(buscar(acMonofasicoEquations, { V: 120, R: 60 })).toEqual({ hallazgos: [], choques: [], avisos: [], carga: 'inductiva' });
  });

  it('explica por qué no se puede calcular con un cero y no lo llama incoherencia', () => {
    const r = buscar(acVelocidadEquations, { XL: 0, XC: 0, f: 60 });
    expect(r.choques).toEqual([]);
    expect(r.avisos.join()).toContain('XC no puede ser 0');
    expect(valores(r)).toEqual(jasmine.objectContaining({ X: 0, L: 0 }));
  });
});

/*
 * Fuente externa: Tony R. Kuphaldt, Lessons in Electric Circuits, vol. II (AC), capítulo 11.
 * https://www.ibiblio.org/kuphaldt/electricCircuits/AC/AC_11.html
 * Carga de 60 Ω y 60,319 Ω a 120 V: Z = 85,078 Ω, I = 1,410 A, P = 119,365 W, Q = 119,998 VAr y S = 169,256 VA.
 */
describe('Buscar por datos: ejemplo de Kuphaldt', () => {
  const datos: Datos = { V: 120, I: 1.41, R: 60, X: 60.319 };

  it('con V, I, R y X obtiene Z, P, Q, S y tan φ sin choques', () => {
    const r = buscar(acMonofasicoEquations, datos);
    expect(r.choques).toEqual([]);
    const v = valores(r);
    for (const [variable, libro] of Object.entries({ Z: 85.078, P: 119.365, Q: 119.998, S: 169.256, 'tan(φ)': Math.tan(45.152 * Math.PI / 180) })) {
      expect(Math.abs(v[variable] / libro - 1)).withContext(`${variable}: ${v[variable]} frente a ${libro}`).toBeLessThan(0.001);
    }
    expect(r.hallazgos.find(h => h.variable === 'Z')!.coinciden).toEqual(['Z = sqrt(R² + X²)']);
  });

  it('si la corriente se lee mal, señala las dos fórmulas de Z', () => {
    const z = buscar(acMonofasicoEquations, { ...datos, I: 2.41 }).choques.find(c => c.variable === 'Z')!;
    expect(z.valores.map(x => x.formula)).toEqual(['Z = V / I', 'Z = sqrt(R² + X²)']);
  });
});
