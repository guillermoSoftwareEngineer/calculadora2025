export interface Equation {
  formula: string;
  variables: string[];
  compute: (inputs: Record<string, number>) => number;
  /** La raíz solo da el valor de X, Q, sen φ o tan φ: el signo lo pone el tipo de carga. */
  signoPorCarga?: true;
}
export type EquationCatalog = Record<string, Equation[]>;

export type TipoCarga = 'inductiva' | 'capacitiva';
/** Pone el signo del tipo de carga en las ecuaciones que lo necesitan: + inductiva, − capacitiva. */
export const aplicarCarga = (ecuacion: Equation, valor: number, carga: TipoCarga): number =>
  ecuacion.signoPorCarga && carga === 'capacitiva' && valor !== 0 ? -valor : valor;

/** Texto de la fórmula con el signo que se aplicó: con carga capacitiva, Q = -sqrt(S² - P²). */
export const formulaAplicada = (ecuacion: Equation, carga: TipoCarga): string =>
  ecuacion.signoPorCarga && carga === 'capacitiva' ? ecuacion.formula.replace(' = ', ' = -') : ecuacion.formula;

// Las claves son el símbolo de la variable que se despeja (ver variables.ts).
// Voltajes y corrientes RMS. Trifásico: estrella equilibrada, V de línea, R por fase.
export const monofasicoEquations: EquationCatalog = {
    'P': [
      { formula: 'P = V² / R', variables: ['V', 'R'], compute: inp => Math.pow(+inp['V'], 2) / +inp['R'] },
      { formula: 'P = I² * R', variables: ['I', 'R'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] },
      { formula: 'P = V * I', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] }
    ],
    'R': [
      { formula: 'R = V / I', variables: ['V', 'I'], compute: inp => +inp['V'] / +inp['I'] },
      { formula: 'R = V² / P', variables: ['V', 'P'], compute: inp => Math.pow(+inp['V'], 2) / +inp['P'] },
      { formula: 'R = P / I²', variables: ['P', 'I'], compute: inp => +inp['P'] / Math.pow(+inp['I'], 2) }
    ],
    'I': [
      { formula: 'I = V / R', variables: ['V', 'R'], compute: inp => +inp['V'] / +inp['R'] },
      { formula: 'I = P / V', variables: ['P', 'V'], compute: inp => +inp['P'] / +inp['V'] },
      { formula: 'I = sqrt(P / R)', variables: ['P', 'R'], compute: inp => Math.sqrt(+inp['P'] / +inp['R']) }
    ],
    'V': [
      { formula: 'V = I * R', variables: ['I', 'R'], compute: inp => +inp['I'] * +inp['R'] },
      { formula: 'V = P / I', variables: ['P', 'I'], compute: inp => +inp['P'] / +inp['I'] },
      { formula: 'V = sqrt(P * R)', variables: ['P', 'R'], compute: inp => Math.sqrt(+inp['P'] * +inp['R']) }
    ]
  };

export const trifasicoEquations: EquationCatalog = {
    'P': [
      { formula: 'P = V * I * sqrt(3)', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] * Math.sqrt(3) },
      { formula: 'P = V² / R', variables: ['V', 'R'], compute: inp => Math.pow(+inp['V'], 2) / +inp['R'] },
      { formula: 'P = 3 * I² * R', variables: ['I', 'R'], compute: inp => 3 * Math.pow(+inp['I'], 2) * +inp['R'] }
    ],
    'R': [
      { formula: 'R = V / (sqrt(3) * I)', variables: ['V', 'I'], compute: inp => +inp['V'] / (Math.sqrt(3) * +inp['I']) },
      { formula: 'R = V² / P', variables: ['V', 'P'], compute: inp => Math.pow(+inp['V'], 2) / +inp['P'] },
      { formula: 'R = P / (3 * I²)', variables: ['P', 'I'], compute: inp => +inp['P'] / (3 * Math.pow(+inp['I'], 2)) }
    ],
    'I': [
      { formula: 'I = V / (R * sqrt(3))', variables: ['V', 'R'], compute: inp => +inp['V'] / (+inp['R'] * Math.sqrt(3)) },
      { formula: 'I = P / (V * sqrt(3))', variables: ['P', 'V'], compute: inp => +inp['P'] / (+inp['V'] * Math.sqrt(3)) },
      { formula: 'I = sqrt(P / (3 * R))', variables: ['P', 'R'], compute: inp => Math.sqrt(+inp['P'] / (3 * +inp['R'])) }
    ],
    'V': [
      { formula: 'V = I * R * sqrt(3)', variables: ['I', 'R'], compute: inp => +inp['I'] * +inp['R'] * Math.sqrt(3) },
      { formula: 'V = P / (I * sqrt(3))', variables: ['P', 'I'], compute: inp => +inp['P'] / (+inp['I'] * Math.sqrt(3)) },
      { formula: 'V = sqrt(P * R)', variables: ['P', 'R'], compute: inp => Math.sqrt(+inp['P'] * +inp['R']) }
    ]
  };

export const acMonofasicoEquations: EquationCatalog = {
    'P': [
      { formula: 'P = V * I * cos(φ)', variables: ['V', 'I', 'cos(φ)'], compute: inp => +inp['V'] * +inp['I'] * +inp['cos(φ)'] },
      { formula: 'P = S * cos(φ)', variables: ['S', 'cos(φ)'], compute: inp => +inp['S'] * +inp['cos(φ)'] },
      { formula: 'P = (V * cos(φ))² / R', variables: ['V', 'cos(φ)', 'R'], compute: inp => Math.pow(+inp['V'] * +inp['cos(φ)'], 2) / +inp['R'] }
    ],
    'S': [
      { formula: 'S = V * I', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] },
      { formula: 'S = P / cos(φ)', variables: ['P', 'cos(φ)'], compute: inp => +inp['P'] / +inp['cos(φ)'] },
      { formula: 'S = I² * R / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] / +inp['cos(φ)'] }
    ],
    'I': [
      { formula: 'I = V * cos(φ) / R', variables: ['V', 'cos(φ)', 'R'], compute: inp => (+inp['V'] * +inp['cos(φ)']) / +inp['R'] },
      { formula: 'I = P / (V * cos(φ))', variables: ['P', 'V', 'cos(φ)'], compute: inp => +inp['P'] / (+inp['V'] * +inp['cos(φ)']) },
      { formula: 'I = S / V', variables: ['S', 'V'], compute: inp => +inp['S'] / +inp['V'] }
    ],
    'R': [
      { formula: 'R = (V * cos(φ)) / I', variables: ['V', 'cos(φ)', 'I'], compute: inp => (+inp['V'] * +inp['cos(φ)']) / +inp['I'] },
      { formula: 'R = (S * cos(φ)) / I²', variables: ['S', 'cos(φ)', 'I'], compute: inp => (+inp['S'] * +inp['cos(φ)']) / Math.pow(+inp['I'], 2) },
      { formula: 'R = (V * cos(φ))² / P', variables: ['V', 'cos(φ)', 'P'], compute: inp => Math.pow(+inp['V'] * +inp['cos(φ)'], 2) / +inp['P'] }
    ],
    'V': [
      { formula: 'V = S / I', variables: ['S', 'I'], compute: inp => +inp['S'] / +inp['I'] },
      { formula: 'V = (I * R) / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: inp => (+inp['I'] * +inp['R']) / +inp['cos(φ)'] },
      { formula: 'V = P / (I * cos(φ))', variables: ['P', 'I', 'cos(φ)'], compute: inp => +inp['P'] / (+inp['I'] * +inp['cos(φ)']) }
    ],
    'cos(φ)': [
      { formula: 'cos(φ) = P / (V * I)', variables: ['P', 'V', 'I'], compute: inp => +inp['P'] / (+inp['V'] * +inp['I']) },
      { formula: 'cos(φ) = P / S', variables: ['P', 'S'], compute: inp => +inp['P'] / +inp['S'] },
      { formula: 'cos(φ) = (I² * R) / S', variables: ['I', 'R', 'S'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] / +inp['S'] }
    ]
  };

export const acVelocidadEquations: EquationCatalog = {
    'ω': [
      { formula: 'ω = 2 * π * f', variables: ['f'], compute: inp => 2 * Math.PI * +inp['f'] },
    ],
    'XL': [
      { formula: 'XL = 2 * π * f * L', variables: ['f', 'L'], compute: inp => 2 * Math.PI * +inp['f'] * +inp['L'] },
      { formula: 'XL = ω * L', variables: ['ω', 'L'], compute: inp => +inp['ω'] * +inp['L'] }
    ],
    'XC': [
      { formula: 'XC = 1 / (2 * π * f * C)', variables: ['f', 'C'], compute: inp => 1 / (2 * Math.PI * +inp['f'] * +inp['C']) },
      { formula: 'XC = 1 / (ω * C)', variables: ['ω', 'C'], compute: inp => 1 / (+inp['ω'] * +inp['C']) }
    ],
    'Z': [
      { formula: 'Z = sqrt(R² + (XL - XC)²)', variables: ['R', 'XL', 'XC'], compute: inp => Math.sqrt(Math.pow(+inp['R'], 2) + Math.pow(+inp['XL'] - +inp['XC'], 2)) }
    ]
  };


export { acGeneralEquations } from './ac-general';
