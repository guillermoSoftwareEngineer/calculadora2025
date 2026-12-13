export interface Equation {
  formula: string;
  variables: string[];
  compute: (inputs: Record<string, number>) => number;
}
export type EquationCatalog = Record<string, Equation[]>;

// Voltajes y corrientes RMS. Trifásico: estrella equilibrada, V de línea, R por fase.
export const monofasicoEquations: EquationCatalog = {
    'Vatios': [
      { formula: 'W = V² / R', variables: ['V', 'R'], compute: inp => Math.pow(+inp['V'], 2) / +inp['R'] },
      { formula: 'W = I² * R', variables: ['I', 'R'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] },
      { formula: 'W = V * I', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] }
    ],
    'Resistencia': [
      { formula: 'R = V / I', variables: ['V', 'I'], compute: inp => +inp['V'] / +inp['I'] },
      { formula: 'R = V² / W', variables: ['V', 'W'], compute: inp => Math.pow(+inp['V'], 2) / +inp['W'] },
      { formula: 'R = W / I²', variables: ['W', 'I'], compute: inp => +inp['W'] / Math.pow(+inp['I'], 2) }
    ],
    'Corriente': [
      { formula: 'I = V / R', variables: ['V', 'R'], compute: inp => +inp['V'] / +inp['R'] },
      { formula: 'I = W / V', variables: ['W', 'V'], compute: inp => +inp['W'] / +inp['V'] },
      { formula: 'I = sqrt(W / R)', variables: ['W', 'R'], compute: inp => Math.sqrt(+inp['W'] / +inp['R']) }
    ],
    'Voltaje': [
      { formula: 'V = I * R', variables: ['I', 'R'], compute: inp => +inp['I'] * +inp['R'] },
      { formula: 'V = W / I', variables: ['W', 'I'], compute: inp => +inp['W'] / +inp['I'] },
      { formula: 'V = sqrt(W * R)', variables: ['W', 'R'], compute: inp => Math.sqrt(+inp['W'] * +inp['R']) }
    ]
  };

export const trifasicoEquations: EquationCatalog = {
    'Vatios': [
      { formula: 'W = V * I * sqrt(3)', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] * Math.sqrt(3) },
      { formula: 'W = V² / R', variables: ['V', 'R'], compute: inp => Math.pow(+inp['V'], 2) / +inp['R'] },
      { formula: 'W = 3 * I² * R', variables: ['I', 'R'], compute: inp => 3 * Math.pow(+inp['I'], 2) * +inp['R'] }
    ],
    'Resistencia': [
      { formula: 'R = V / (sqrt(3) * I)', variables: ['V', 'I'], compute: inp => +inp['V'] / (Math.sqrt(3) * +inp['I']) },
      { formula: 'R = V² / W', variables: ['V', 'W'], compute: inp => Math.pow(+inp['V'], 2) / +inp['W'] },
      { formula: 'R = W / (3 * I²)', variables: ['W', 'I'], compute: inp => +inp['W'] / (3 * Math.pow(+inp['I'], 2)) }
    ],
    'Corriente': [
      { formula: 'I = V / (R * sqrt(3))', variables: ['V', 'R'], compute: inp => +inp['V'] / (+inp['R'] * Math.sqrt(3)) },
      { formula: 'I = W / (V * sqrt(3))', variables: ['W', 'V'], compute: inp => +inp['W'] / (+inp['V'] * Math.sqrt(3)) },
      { formula: 'I = sqrt(W / (3 * R))', variables: ['W', 'R'], compute: inp => Math.sqrt(+inp['W'] / (3 * +inp['R'])) }
    ],
    'Voltaje': [
      { formula: 'V = I * R * sqrt(3)', variables: ['I', 'R'], compute: inp => +inp['I'] * +inp['R'] * Math.sqrt(3) },
      { formula: 'V = W / (I * sqrt(3))', variables: ['W', 'I'], compute: inp => +inp['W'] / (+inp['I'] * Math.sqrt(3)) },
      { formula: 'V = sqrt(W * R)', variables: ['W', 'R'], compute: inp => Math.sqrt(+inp['W'] * +inp['R']) }
    ]
  };

export const acMonofasicoEquations: EquationCatalog = {
    'Potencia': [
      { formula: 'W = V * I * cos(φ)', variables: ['V', 'I', 'cos(φ)'], compute: inp => +inp['V'] * +inp['I'] * +inp['cos(φ)'] },
      { formula: 'W = VA * cos(φ)', variables: ['VA', 'cos(φ)'], compute: inp => +inp['VA'] * +inp['cos(φ)'] },
      { formula: 'W = (V * cos(φ))² / R', variables: ['V', 'cos(φ)', 'R'], compute: inp => Math.pow(+inp['V'] * +inp['cos(φ)'], 2) / +inp['R'] }
    ],
    'VA': [
      { formula: 'VA = V * I', variables: ['V', 'I'], compute: inp => +inp['V'] * +inp['I'] },
      { formula: 'VA = W / cos(φ)', variables: ['W', 'cos(φ)'], compute: inp => +inp['W'] / +inp['cos(φ)'] },
      { formula: 'VA = I² * R / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] / +inp['cos(φ)'] }
    ],
    'Corriente': [
      { formula: 'I = V * cos(φ) / R', variables: ['V', 'cos(φ)', 'R'], compute: inp => (+inp['V'] * +inp['cos(φ)']) / +inp['R'] },
      { formula: 'I = W / (V * cos(φ))', variables: ['W', 'V', 'cos(φ)'], compute: inp => +inp['W'] / (+inp['V'] * +inp['cos(φ)']) },
      { formula: 'I = VA / V', variables: ['VA', 'V'], compute: inp => +inp['VA'] / +inp['V'] }
    ],
    'Resistencia': [
      { formula: 'R = (V * cos(φ)) / I', variables: ['V', 'cos(φ)', 'I'], compute: inp => (+inp['V'] * +inp['cos(φ)']) / +inp['I'] },
      { formula: 'R = (VA * cos(φ)) / I²', variables: ['VA', 'cos(φ)', 'I'], compute: inp => (+inp['VA'] * +inp['cos(φ)']) / Math.pow(+inp['I'], 2) },
      { formula: 'R = (V * cos(φ))² / W', variables: ['V', 'cos(φ)', 'W'], compute: inp => Math.pow(+inp['V'] * +inp['cos(φ)'], 2) / +inp['W'] }
    ],
    'Voltaje': [
      { formula: 'V = VA / I', variables: ['VA', 'I'], compute: inp => +inp['VA'] / +inp['I'] },
      { formula: 'V = (I * R) / cos(φ)', variables: ['I', 'R', 'cos(φ)'], compute: inp => (+inp['I'] * +inp['R']) / +inp['cos(φ)'] },
      { formula: 'V = W / (I * cos(φ))', variables: ['W', 'I', 'cos(φ)'], compute: inp => +inp['W'] / (+inp['I'] * +inp['cos(φ)']) }
    ],
    'coseno de φ': [
      { formula: 'cos(φ) = W / (V * I)', variables: ['W', 'V', 'I'], compute: inp => +inp['W'] / (+inp['V'] * +inp['I']) },
      { formula: 'cos(φ) = W / VA', variables: ['W', 'VA'], compute: inp => +inp['W'] / +inp['VA'] },
      { formula: 'cos(φ) = (I² * R) / VA', variables: ['I', 'R', 'VA'], compute: inp => Math.pow(+inp['I'], 2) * +inp['R'] / +inp['VA'] }
    ]
  };

export const acVelocidadEquations: EquationCatalog = {
    'Frecuencia Angular (ω)': [
      { formula: 'ω = 2 * π * f', variables: ['f'], compute: inp => 2 * Math.PI * +inp['f'] },
    ],
    'Reactancia Inductiva (XL)': [
      { formula: 'XL = 2 * π * f * L', variables: ['f', 'L'], compute: inp => 2 * Math.PI * +inp['f'] * +inp['L'] },
      { formula: 'XL = ω * L', variables: ['ω', 'L'], compute: inp => +inp['ω'] * +inp['L'] }
    ],
    'Reactancia Capacitiva (XC)': [
      { formula: 'XC = 1 / (2 * π * f * C)', variables: ['f', 'C'], compute: inp => 1 / (2 * Math.PI * +inp['f'] * +inp['C']) },
      { formula: 'XC = 1 / (ω * C)', variables: ['ω', 'C'], compute: inp => 1 / (+inp['ω'] * +inp['C']) }
    ],
    'Impedancia (Z)': [
      { formula: 'Z = sqrt(R² + (XL - XC)²)', variables: ['R', 'XL', 'XC'], compute: inp => Math.sqrt(Math.pow(+inp['R'], 2) + Math.pow(+inp['XL'] - +inp['XC'], 2)) }
    ]
  };


export { acGeneralEquations } from './ac-general';
