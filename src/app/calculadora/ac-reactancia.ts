import type { EquationCatalog } from './equations';

// Circuito RLC serie. L en henrios y C en faradios; XL y XC sin signo.
// X = XL − XC es positiva si domina la bobina y negativa si domina el condensador.
export const acVelocidadEquations: EquationCatalog = {
  ω: [
    { formula: 'ω = 2 * π * f', variables: ['f'], compute: p => 2 * Math.PI * p['f'] },
    { formula: 'ω = XL / L', variables: ['XL', 'L'], compute: p => p['XL'] / p['L'] },
    { formula: 'ω = 1 / (XC * C)', variables: ['XC', 'C'], compute: p => 1 / (p['XC'] * p['C']) }
  ],
  f: [
    { formula: 'f = ω / (2 * π)', variables: ['ω'], compute: p => p['ω'] / (2 * Math.PI) },
    { formula: 'f = XL / (2 * π * L)', variables: ['XL', 'L'], compute: p => p['XL'] / (2 * Math.PI * p['L']) },
    { formula: 'f = 1 / (2 * π * XC * C)', variables: ['XC', 'C'], compute: p => 1 / (2 * Math.PI * p['XC'] * p['C']) }
  ],
  XL: [
    { formula: 'XL = 2 * π * f * L', variables: ['f', 'L'], compute: p => 2 * Math.PI * p['f'] * p['L'] },
    { formula: 'XL = ω * L', variables: ['ω', 'L'], compute: p => p['ω'] * p['L'] },
    { formula: 'XL = X + XC', variables: ['X', 'XC'], compute: p => p['X'] + p['XC'] }
  ],
  XC: [
    { formula: 'XC = 1 / (2 * π * f * C)', variables: ['f', 'C'], compute: p => 1 / (2 * Math.PI * p['f'] * p['C']) },
    { formula: 'XC = 1 / (ω * C)', variables: ['ω', 'C'], compute: p => 1 / (p['ω'] * p['C']) },
    { formula: 'XC = XL - X', variables: ['XL', 'X'], compute: p => p['XL'] - p['X'] }
  ],
  X: [
    { formula: 'X = XL - XC', variables: ['XL', 'XC'], compute: p => p['XL'] - p['XC'] },
    { formula: 'X = 2 * π * f * L - 1 / (2 * π * f * C)', variables: ['f', 'L', 'C'], compute: p => 2 * Math.PI * p['f'] * p['L'] - 1 / (2 * Math.PI * p['f'] * p['C']) },
    { formula: 'X = ω * L - 1 / (ω * C)', variables: ['ω', 'L', 'C'], compute: p => p['ω'] * p['L'] - 1 / (p['ω'] * p['C']) },
    { formula: 'X = sqrt(Z² - R²)', variables: ['Z', 'R'], signoPorCarga: true, compute: p => Math.sqrt(p['Z'] ** 2 - p['R'] ** 2) }
  ],
  L: [
    { formula: 'L = XL / (2 * π * f)', variables: ['XL', 'f'], compute: p => p['XL'] / (2 * Math.PI * p['f']) },
    { formula: 'L = XL / ω', variables: ['XL', 'ω'], compute: p => p['XL'] / p['ω'] }
  ],
  C: [
    { formula: 'C = 1 / (2 * π * f * XC)', variables: ['f', 'XC'], compute: p => 1 / (2 * Math.PI * p['f'] * p['XC']) },
    { formula: 'C = 1 / (ω * XC)', variables: ['ω', 'XC'], compute: p => 1 / (p['ω'] * p['XC']) }
  ],
  Z: [
    { formula: 'Z = sqrt(R² + (XL - XC)²)', variables: ['R', 'XL', 'XC'], compute: p => Math.hypot(p['R'], p['XL'] - p['XC']) },
    { formula: 'Z = sqrt(R² + X²)', variables: ['R', 'X'], compute: p => Math.hypot(p['R'], p['X']) }
  ]
};
