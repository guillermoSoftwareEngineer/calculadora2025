import type { EquationCatalog } from './equations';

// Estrella equilibrada: V línea-línea, I línea, R/X/Z por fase.
// Potencias totales en W, VA y VAr. X y Q positivos para cargas inductivas, negativos para capacitivas.
export const acGeneralEquations: EquationCatalog = {
  P: [
    { formula: 'P = sqrt(3) * V * I * cos(φ)', variables: ['V', 'I', 'cos(φ)'], compute: p => Math.sqrt(3) * p['V'] * p['I'] * p['cos(φ)'] },
    { formula: 'P = 3 * I² * R', variables: ['I', 'R'], compute: p => 3 * p['I'] ** 2 * p['R'] },
    { formula: 'P = S * cos(φ)', variables: ['S', 'cos(φ)'], compute: p => p['S'] * p['cos(φ)'] },
    { formula: 'P = (V * cos(φ))² / R', variables: ['V', 'cos(φ)', 'R'], compute: p => (p['V'] * p['cos(φ)']) ** 2 / p['R'] },
    { formula: 'P = Q / tan(φ)', variables: ['Q', 'tan(φ)'], compute: p => p['Q'] / p['tan(φ)'] }
  ],
  S: [
    { formula: 'S = P / cos(φ)', variables: ['P', 'cos(φ)'], compute: p => p['P'] / p['cos(φ)'] },
    { formula: 'S = sqrt(P² + Q²)', variables: ['P', 'Q'], compute: p => Math.hypot(p['P'], p['Q']) },
    { formula: 'S = 3 * I² * Z', variables: ['I', 'Z'], compute: p => 3 * p['I'] ** 2 * p['Z'] },
    { formula: 'S = sqrt(3) * V * I', variables: ['V', 'I'], compute: p => Math.sqrt(3) * p['V'] * p['I'] }
  ],
  Q: [
    { formula: 'Q = S * sen(φ)', variables: ['S', 'sen(φ)'], compute: p => p['S'] * p['sen(φ)'] },
    { formula: 'Q = P * tan(φ)', variables: ['P', 'tan(φ)'], compute: p => p['P'] * p['tan(φ)'] },
    { formula: 'Q = 3 * I² * X', variables: ['I', 'X'], compute: p => 3 * p['I'] ** 2 * p['X'] },
    { formula: 'Q = sqrt(3) * V * I * sen(φ)', variables: ['V', 'I', 'sen(φ)'], compute: p => Math.sqrt(3) * p['V'] * p['I'] * p['sen(φ)'] }
  ],
  X: [
    { formula: 'X = R * tan(φ)', variables: ['R', 'tan(φ)'], compute: p => p['R'] * p['tan(φ)'] },
    { formula: 'X = Z * sen(φ)', variables: ['Z', 'sen(φ)'], compute: p => p['Z'] * p['sen(φ)'] },
    { formula: 'X = Q / (3 * I²)', variables: ['Q', 'I'], compute: p => p['Q'] / (3 * p['I'] ** 2) }
  ],
  I: [
    { formula: 'I = V / (sqrt(3) * Z)', variables: ['V', 'Z'], compute: p => p['V'] / (Math.sqrt(3) * p['Z']) },
    { formula: 'I = P / (sqrt(3) * V * cos(φ))', variables: ['P', 'V', 'cos(φ)'], compute: p => p['P'] / (Math.sqrt(3) * p['V'] * p['cos(φ)']) },
    { formula: 'I = S / (sqrt(3) * V)', variables: ['S', 'V'], compute: p => p['S'] / (Math.sqrt(3) * p['V']) },
    { formula: 'I = sqrt(P / (3 * R))', variables: ['P', 'R'], compute: p => Math.sqrt(p['P'] / (3 * p['R'])) }
  ],
  V: [
    { formula: 'V = sqrt(3) * I * Z', variables: ['I', 'Z'], compute: p => Math.sqrt(3) * p['I'] * p['Z'] },
    { formula: 'V = S / (sqrt(3) * I)', variables: ['S', 'I'], compute: p => p['S'] / (Math.sqrt(3) * p['I']) },
    { formula: 'V = sqrt(P * R) / cos(φ)', variables: ['P', 'R', 'cos(φ)'], compute: p => Math.sqrt(p['P'] * p['R']) / p['cos(φ)'] }
  ],
  R: [
    { formula: 'R = Z * cos(φ)', variables: ['Z', 'cos(φ)'], compute: p => p['Z'] * p['cos(φ)'] },
    { formula: 'R = sqrt(Z² - X²)', variables: ['Z', 'X'], compute: p => Math.sqrt(p['Z'] ** 2 - p['X'] ** 2) },
    { formula: 'R = V * cos(φ) / (sqrt(3) * I)', variables: ['V', 'cos(φ)', 'I'], compute: p => p['V'] * p['cos(φ)'] / (Math.sqrt(3) * p['I']) },
    { formula: 'R = P / (3 * I²)', variables: ['P', 'I'], compute: p => p['P'] / (3 * p['I'] ** 2) }
  ],
  'tan(φ)': [
    { formula: 'tan(φ) = Q / P', variables: ['Q', 'P'], compute: p => p['Q'] / p['P'] },
    { formula: 'tan(φ) = X / R', variables: ['X', 'R'], compute: p => p['X'] / p['R'] },
    { formula: 'tan(φ) = sen(φ) / cos(φ)', variables: ['sen(φ)', 'cos(φ)'], compute: p => p['sen(φ)'] / p['cos(φ)'] }
  ],
  'cos(φ)': [
    { formula: 'cos(φ) = P / S', variables: ['P', 'S'], compute: p => p['P'] / p['S'] },
    { formula: 'cos(φ) = R / Z', variables: ['R', 'Z'], compute: p => p['R'] / p['Z'] },
    { formula: 'cos(φ) = 1 / sqrt(1 + tan²(φ))', variables: ['tan(φ)'], compute: p => 1 / Math.hypot(1, p['tan(φ)']) }
  ],
  'sen(φ)': [
    { formula: 'sen(φ) = Q / S', variables: ['Q', 'S'], compute: p => p['Q'] / p['S'] },
    { formula: 'sen(φ) = X / Z', variables: ['X', 'Z'], compute: p => p['X'] / p['Z'] },
    { formula: 'sen(φ) = cos(φ) * tan(φ)', variables: ['cos(φ)', 'tan(φ)'], compute: p => p['cos(φ)'] * p['tan(φ)'] }
  ]
};
