import type { EquationCatalog } from './equations';

// Un circuito monofásico sinusoidal: V e I eficaces; R y X son las partes de la impedancia y Z, su módulo.
// Potencias en W, VA y VAr. X y Q positivos para cargas inductivas, negativos para capacitivas.
export const acMonofasicoEquations: EquationCatalog = {
  P: [
    { formula: 'P = V * I * cos(φ)', variables: ['V', 'I', 'cos(φ)'], compute: p => p['V'] * p['I'] * p['cos(φ)'] },
    { formula: 'P = S * cos(φ)', variables: ['S', 'cos(φ)'], compute: p => p['S'] * p['cos(φ)'] },
    { formula: 'P = (V * cos(φ))² / R', variables: ['V', 'cos(φ)', 'R'], compute: p => (p['V'] * p['cos(φ)']) ** 2 / p['R'] },
    { formula: 'P = I² * R', variables: ['I', 'R'], compute: p => p['I'] ** 2 * p['R'] },
    { formula: 'P = Q / tan(φ)', variables: ['Q', 'tan(φ)'], compute: p => p['Q'] / p['tan(φ)'] },
    { formula: 'P = sqrt(S² - Q²)', variables: ['S', 'Q'], compute: p => Math.sqrt(p['S'] ** 2 - p['Q'] ** 2) },
    { formula: 'P = V² * cos(φ) / Z', variables: ['V', 'cos(φ)', 'Z'], compute: p => p['V'] ** 2 * p['cos(φ)'] / p['Z'] }
  ],
  S: [
    { formula: 'S = V * I', variables: ['V', 'I'], compute: p => p['V'] * p['I'] },
    { formula: 'S = P / cos(φ)', variables: ['P', 'cos(φ)'], compute: p => p['P'] / p['cos(φ)'] },
    { formula: 'S = I² * R / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: p => p['I'] ** 2 * p['R'] / p['cos(φ)'] },
    { formula: 'S = sqrt(P² + Q²)', variables: ['P', 'Q'], compute: p => Math.hypot(p['P'], p['Q']) },
    { formula: 'S = I² * Z', variables: ['I', 'Z'], compute: p => p['I'] ** 2 * p['Z'] },
    { formula: 'S = V² / Z', variables: ['V', 'Z'], compute: p => p['V'] ** 2 / p['Z'] }
  ],
  Q: [
    { formula: 'Q = V * I * sen(φ)', variables: ['V', 'I', 'sen(φ)'], compute: p => p['V'] * p['I'] * p['sen(φ)'] },
    { formula: 'Q = S * sen(φ)', variables: ['S', 'sen(φ)'], compute: p => p['S'] * p['sen(φ)'] },
    { formula: 'Q = P * tan(φ)', variables: ['P', 'tan(φ)'], compute: p => p['P'] * p['tan(φ)'] },
    { formula: 'Q = I² * X', variables: ['I', 'X'], compute: p => p['I'] ** 2 * p['X'] },
    { formula: 'Q = sqrt(S² - P²)', variables: ['S', 'P'], signoPorCarga: true, compute: p => Math.sqrt(p['S'] ** 2 - p['P'] ** 2) }
  ],
  V: [
    { formula: 'V = S / I', variables: ['S', 'I'], compute: p => p['S'] / p['I'] },
    { formula: 'V = (I * R) / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: p => (p['I'] * p['R']) / p['cos(φ)'] },
    { formula: 'V = P / (I * cos(φ))', variables: ['P', 'I', 'cos(φ)'], compute: p => p['P'] / (p['I'] * p['cos(φ)']) },
    { formula: 'V = I * Z', variables: ['I', 'Z'], compute: p => p['I'] * p['Z'] },
    { formula: 'V = sqrt(P * R) / cos(φ)', variables: ['P', 'R', 'cos(φ)'], compute: p => Math.sqrt(p['P'] * p['R']) / p['cos(φ)'] },
    { formula: 'V = sqrt(P * Z / cos(φ))', variables: ['P', 'Z', 'cos(φ)'], compute: p => Math.sqrt(p['P'] * p['Z'] / p['cos(φ)']) }
  ],
  I: [
    { formula: 'I = V * cos(φ) / R', variables: ['V', 'cos(φ)', 'R'], compute: p => (p['V'] * p['cos(φ)']) / p['R'] },
    { formula: 'I = P / (V * cos(φ))', variables: ['P', 'V', 'cos(φ)'], compute: p => p['P'] / (p['V'] * p['cos(φ)']) },
    { formula: 'I = S / V', variables: ['S', 'V'], compute: p => p['S'] / p['V'] },
    { formula: 'I = V / Z', variables: ['V', 'Z'], compute: p => p['V'] / p['Z'] },
    { formula: 'I = sqrt(P / R)', variables: ['P', 'R'], compute: p => Math.sqrt(p['P'] / p['R']) },
    { formula: 'I = sqrt(Q / X)', variables: ['Q', 'X'], compute: p => Math.sqrt(p['Q'] / p['X']) },
    { formula: 'I = Q / (V * sen(φ))', variables: ['Q', 'V', 'sen(φ)'], compute: p => p['Q'] / (p['V'] * p['sen(φ)']) }
  ],
  Z: [
    { formula: 'Z = V / I', variables: ['V', 'I'], compute: p => p['V'] / p['I'] },
    { formula: 'Z = sqrt(R² + X²)', variables: ['R', 'X'], compute: p => Math.hypot(p['R'], p['X']) },
    { formula: 'Z = R / cos(φ)', variables: ['R', 'cos(φ)'], compute: p => p['R'] / p['cos(φ)'] },
    { formula: 'Z = X / sen(φ)', variables: ['X', 'sen(φ)'], compute: p => p['X'] / p['sen(φ)'] },
    { formula: 'Z = S / I²', variables: ['S', 'I'], compute: p => p['S'] / p['I'] ** 2 }
  ],
  R: [
    { formula: 'R = (V * cos(φ)) / I', variables: ['V', 'cos(φ)', 'I'], compute: p => (p['V'] * p['cos(φ)']) / p['I'] },
    { formula: 'R = (S * cos(φ)) / I²', variables: ['S', 'cos(φ)', 'I'], compute: p => (p['S'] * p['cos(φ)']) / p['I'] ** 2 },
    { formula: 'R = (V * cos(φ))² / P', variables: ['V', 'cos(φ)', 'P'], compute: p => (p['V'] * p['cos(φ)']) ** 2 / p['P'] },
    { formula: 'R = Z * cos(φ)', variables: ['Z', 'cos(φ)'], compute: p => p['Z'] * p['cos(φ)'] },
    { formula: 'R = sqrt(Z² - X²)', variables: ['Z', 'X'], compute: p => Math.sqrt(p['Z'] ** 2 - p['X'] ** 2) },
    { formula: 'R = P / I²', variables: ['P', 'I'], compute: p => p['P'] / p['I'] ** 2 },
    { formula: 'R = X / tan(φ)', variables: ['X', 'tan(φ)'], compute: p => p['X'] / p['tan(φ)'] },
    { formula: 'R = V² * P / (P² + Q²)', variables: ['V', 'P', 'Q'], compute: p => p['V'] ** 2 * p['P'] / (p['P'] ** 2 + p['Q'] ** 2) }
  ],
  X: [
    { formula: 'X = Z * sen(φ)', variables: ['Z', 'sen(φ)'], compute: p => p['Z'] * p['sen(φ)'] },
    { formula: 'X = sqrt(Z² - R²)', variables: ['Z', 'R'], signoPorCarga: true, compute: p => Math.sqrt(p['Z'] ** 2 - p['R'] ** 2) },
    { formula: 'X = R * tan(φ)', variables: ['R', 'tan(φ)'], compute: p => p['R'] * p['tan(φ)'] },
    { formula: 'X = Q / I²', variables: ['Q', 'I'], compute: p => p['Q'] / p['I'] ** 2 },
    { formula: 'X = V² * Q / (P² + Q²)', variables: ['V', 'Q', 'P'], compute: p => p['V'] ** 2 * p['Q'] / (p['P'] ** 2 + p['Q'] ** 2) }
  ],
  'cos(φ)': [
    { formula: 'cos(φ) = P / (V * I)', variables: ['P', 'V', 'I'], compute: p => p['P'] / (p['V'] * p['I']) },
    { formula: 'cos(φ) = P / S', variables: ['P', 'S'], compute: p => p['P'] / p['S'] },
    { formula: 'cos(φ) = (I² * R) / S', variables: ['I', 'R', 'S'], compute: p => p['I'] ** 2 * p['R'] / p['S'] },
    { formula: 'cos(φ) = R / Z', variables: ['R', 'Z'], compute: p => p['R'] / p['Z'] },
    { formula: 'cos(φ) = 1 / sqrt(1 + tan²(φ))', variables: ['tan(φ)'], compute: p => 1 / Math.hypot(1, p['tan(φ)']) },
    { formula: 'cos(φ) = sqrt(1 - sen²(φ))', variables: ['sen(φ)'], compute: p => Math.sqrt(1 - p['sen(φ)'] ** 2) }
  ],
  'sen(φ)': [
    { formula: 'sen(φ) = Q / S', variables: ['Q', 'S'], compute: p => p['Q'] / p['S'] },
    { formula: 'sen(φ) = X / Z', variables: ['X', 'Z'], compute: p => p['X'] / p['Z'] },
    { formula: 'sen(φ) = Q / (V * I)', variables: ['Q', 'V', 'I'], compute: p => p['Q'] / (p['V'] * p['I']) },
    { formula: 'sen(φ) = cos(φ) * tan(φ)', variables: ['cos(φ)', 'tan(φ)'], compute: p => p['cos(φ)'] * p['tan(φ)'] },
    { formula: 'sen(φ) = sqrt(1 - cos²(φ))', variables: ['cos(φ)'], signoPorCarga: true, compute: p => Math.sqrt(1 - p['cos(φ)'] ** 2) }
  ],
  'tan(φ)': [
    { formula: 'tan(φ) = Q / P', variables: ['Q', 'P'], compute: p => p['Q'] / p['P'] },
    { formula: 'tan(φ) = X / R', variables: ['X', 'R'], compute: p => p['X'] / p['R'] },
    { formula: 'tan(φ) = sen(φ) / cos(φ)', variables: ['sen(φ)', 'cos(φ)'], compute: p => p['sen(φ)'] / p['cos(φ)'] },
    { formula: 'tan(φ) = sqrt(S² - P²) / P', variables: ['S', 'P'], signoPorCarga: true, compute: p => Math.sqrt(p['S'] ** 2 - p['P'] ** 2) / p['P'] }
  ]
};
