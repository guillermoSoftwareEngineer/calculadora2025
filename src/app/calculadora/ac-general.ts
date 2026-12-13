import type { EquationCatalog } from './equations';

// Estrella equilibrada: V línea-línea, I línea, R/X/Z por fase.
// Potencias totales. X y Q positivos para cargas inductivas, negativos para capacitivas.
export const acGeneralEquations: EquationCatalog = {
  KVAR: [
    { formula: 'kVAR = kVA * sen(φ)', variables: ['kVA', 'sen(φ)'], compute: p => p['kVA'] * p['sen(φ)'] },
    { formula: 'kVAR = kW * tan(φ)', variables: ['kW', 'tan(φ)'], compute: p => p['kW'] * p['tan(φ)'] },
    { formula: 'kVAR = 3 * I² * X / 1000', variables: ['I', 'X'], compute: p => 3 * p['I'] ** 2 * p['X'] / 1000 },
    { formula: 'kVAR = sqrt(3) * V * I * sen(φ) / 1000', variables: ['V', 'I', 'sen(φ)'], compute: p => Math.sqrt(3) * p['V'] * p['I'] * p['sen(φ)'] / 1000 }
  ],
  KW: [
    { formula: 'kW = kVA * cos(φ)', variables: ['kVA', 'cos(φ)'], compute: p => p['kVA'] * p['cos(φ)'] },
    { formula: 'kW = kVAR / tan(φ)', variables: ['kVAR', 'tan(φ)'], compute: p => p['kVAR'] / p['tan(φ)'] },
    { formula: 'kW = 3 * I² * R / 1000', variables: ['I', 'R'], compute: p => 3 * p['I'] ** 2 * p['R'] / 1000 },
    { formula: 'kW = sqrt(3) * V * I * cos(φ) / 1000', variables: ['V', 'I', 'cos(φ)'], compute: p => Math.sqrt(3) * p['V'] * p['I'] * p['cos(φ)'] / 1000 }
  ],
  KVA: [
    { formula: 'kVA = kW / cos(φ)', variables: ['kW', 'cos(φ)'], compute: p => p['kW'] / p['cos(φ)'] },
    { formula: 'kVA = sqrt(kW² + kVAR²)', variables: ['kW', 'kVAR'], compute: p => Math.hypot(p['kW'], p['kVAR']) },
    { formula: 'kVA = 3 * I² * Z / 1000', variables: ['I', 'Z'], compute: p => 3 * p['I'] ** 2 * p['Z'] / 1000 },
    { formula: 'kVA = sqrt(3) * V * I / 1000', variables: ['V', 'I'], compute: p => Math.sqrt(3) * p['V'] * p['I'] / 1000 }
  ],
  X: [
    { formula: 'X = R * tan(φ)', variables: ['R', 'tan(φ)'], compute: p => p['R'] * p['tan(φ)'] },
    { formula: 'X = Z * sen(φ)', variables: ['Z', 'sen(φ)'], compute: p => p['Z'] * p['sen(φ)'] },
    { formula: 'X = VAR / (3 * I²)', variables: ['VAR', 'I'], compute: p => p['VAR'] / (3 * p['I'] ** 2) }
  ],
  I: [
    { formula: 'I = V / (sqrt(3) * Z)', variables: ['V', 'Z'], compute: p => p['V'] / (Math.sqrt(3) * p['Z']) },
    { formula: 'I = W / (sqrt(3) * V * cos(φ))', variables: ['W', 'V', 'cos(φ)'], compute: p => p['W'] / (Math.sqrt(3) * p['V'] * p['cos(φ)']) },
    { formula: 'I = 1000 * kVA / (sqrt(3) * V)', variables: ['kVA', 'V'], compute: p => 1000 * p['kVA'] / (Math.sqrt(3) * p['V']) },
    { formula: 'I = sqrt(W / (3 * R))', variables: ['W', 'R'], compute: p => Math.sqrt(p['W'] / (3 * p['R'])) }
  ],
  V: [
    { formula: 'V = sqrt(3) * I * Z', variables: ['I', 'Z'], compute: p => Math.sqrt(3) * p['I'] * p['Z'] },
    { formula: 'V = 1000 * kVA / (sqrt(3) * I)', variables: ['kVA', 'I'], compute: p => 1000 * p['kVA'] / (Math.sqrt(3) * p['I']) },
    { formula: 'V = sqrt(W * R) / cos(φ)', variables: ['W', 'R', 'cos(φ)'], compute: p => Math.sqrt(p['W'] * p['R']) / p['cos(φ)'] }
  ],
  R: [
    { formula: 'R = Z * cos(φ)', variables: ['Z', 'cos(φ)'], compute: p => p['Z'] * p['cos(φ)'] },
    { formula: 'R = sqrt(Z² - X²)', variables: ['Z', 'X'], compute: p => Math.sqrt(p['Z'] ** 2 - p['X'] ** 2) },
    { formula: 'R = V * cos(φ) / (sqrt(3) * I)', variables: ['V', 'cos(φ)', 'I'], compute: p => p['V'] * p['cos(φ)'] / (Math.sqrt(3) * p['I']) },
    { formula: 'R = W / (3 * I²)', variables: ['W', 'I'], compute: p => p['W'] / (3 * p['I'] ** 2) }
  ],
  W: [
    { formula: 'W = sqrt(3) * V * I * cos(φ)', variables: ['V', 'I', 'cos(φ)'], compute: p => Math.sqrt(3) * p['V'] * p['I'] * p['cos(φ)'] },
    { formula: 'W = 3 * I² * R', variables: ['I', 'R'], compute: p => 3 * p['I'] ** 2 * p['R'] },
    { formula: 'W = VA * cos(φ)', variables: ['VA', 'cos(φ)'], compute: p => p['VA'] * p['cos(φ)'] },
    { formula: 'W = (V * cos(φ))² / R', variables: ['V', 'cos(φ)', 'R'], compute: p => (p['V'] * p['cos(φ)']) ** 2 / p['R'] }
  ],
  'tan(φ)': [
    { formula: 'tan(φ) = VAR / W', variables: ['VAR', 'W'], compute: p => p['VAR'] / p['W'] },
    { formula: 'tan(φ) = X / R', variables: ['X', 'R'], compute: p => p['X'] / p['R'] },
    { formula: 'tan(φ) = sen(φ) / cos(φ)', variables: ['sen(φ)', 'cos(φ)'], compute: p => p['sen(φ)'] / p['cos(φ)'] }
  ],
  'cos(φ)': [
    { formula: 'cos(φ) = W / VA', variables: ['W', 'VA'], compute: p => p['W'] / p['VA'] },
    { formula: 'cos(φ) = R / Z', variables: ['R', 'Z'], compute: p => p['R'] / p['Z'] },
    { formula: 'cos(φ) = 1 / sqrt(1 + tan²(φ))', variables: ['tan(φ)'], compute: p => 1 / Math.hypot(1, p['tan(φ)']) }
  ],
  'sen(φ)': [
    { formula: 'sen(φ) = VAR / VA', variables: ['VAR', 'VA'], compute: p => p['VAR'] / p['VA'] },
    { formula: 'sen(φ) = X / Z', variables: ['X', 'Z'], compute: p => p['X'] / p['Z'] },
    { formula: 'sen(φ) = cos(φ) * tan(φ)', variables: ['cos(φ)', 'tan(φ)'], compute: p => p['cos(φ)'] * p['tan(φ)'] }
  ]
};
