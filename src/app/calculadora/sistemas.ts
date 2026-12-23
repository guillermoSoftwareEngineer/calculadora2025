import { EquationCatalog, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { nombreDe } from './variables';

/** La clave es la que llevan los enlaces compartidos en `s`: no cambiarla. */
export const systems: Record<string, { label: string; catalog: EquationCatalog }> = {
  mono: { label: 'Sistemas monofásicos', catalog: monofasicoEquations },
  tri: { label: 'Sistemas trifásicos', catalog: trifasicoEquations },
  ac: { label: 'Análisis AC monofásico', catalog: acMonofasicoEquations },
  rlc: { label: 'Análisis AC reactancia', catalog: acVelocidadEquations },
  general: { label: 'Análisis AC trifásico', catalog: acGeneralEquations }
};

export const SISTEMAS: string[] = [
  'Sistemas monofásicos',
  'Sistemas trifásicos',
  'Análisis AC monofásico',
  'Análisis AC reactancia',
  'Análisis AC trifásico'
];

/** Variables que se pueden calcular en cada sistema, en el orden del menú. */
export const VARIABLES_DE: Record<string, string[]> = {
  'Sistemas monofásicos': ['P', 'R', 'I', 'V'],
  'Sistemas trifásicos': ['P', 'R', 'I', 'V'],
  'Análisis AC monofásico': ['P', 'S', 'Q', 'V', 'I', 'Z', 'R', 'X', 'cos(φ)', 'sen(φ)', 'tan(φ)'],
  'Análisis AC reactancia': ['ω', 'f', 'XL', 'XC', 'X', 'L', 'C', 'Z'],
  'Análisis AC trifásico': ['P', 'S', 'Q', 'V', 'I', 'Z', 'R', 'X', 'cos(φ)', 'sen(φ)', 'tan(φ)']
};

/** Qué supone cada módulo. Se muestra junto a la fórmula, en el resultado y en el texto copiado. */
export const CONVENCIONES: Record<string, { supuesto: string; detalle: string }> = {
  'Sistemas monofásicos': { supuesto: 'Carga resistiva (cos φ = 1)',
    detalle: 'Si hay desfase, por ejemplo en un motor, usa Análisis AC monofásico.' },
  'Sistemas trifásicos': { supuesto: 'Sistema equilibrado con carga resistiva (cos φ = 1)',
    detalle: 'V e I de línea y potencia total. Si hay desfase, por ejemplo en un motor, usa Análisis AC trifásico.' },
  'Análisis AC monofásico': { supuesto: 'Circuito monofásico sinusoidal',
    detalle: 'V e I en valores eficaces. R y X son las partes resistiva y reactiva de la impedancia; Z es su módulo. X, Q, sen(φ) y tan(φ) son positivos en cargas inductivas y negativos en capacitivas.' },
  'Análisis AC reactancia': { supuesto: 'Circuito RLC serie',
    detalle: 'XL y XC se escriben sin signo. X = XL − XC es positiva si domina la bobina (carga inductiva) y negativa si domina el condensador (capacitiva). Z es el módulo de la impedancia.' },
  'Análisis AC trifásico': { supuesto: 'Sistema equilibrado',
    detalle: 'V e I de línea y potencias totales. X, Q, sen(φ) y tan(φ) son positivos en cargas inductivas y negativos en capacitivas.' }
};

export const esSistemaTrifasico = (sistema: string): boolean => ['Sistemas trifásicos', 'Análisis AC trifásico'].includes(sistema);

export function nombreEnSistema(variable: string, sistema: string): string {
  const nombre = nombreDe(variable);
  if (!esSistemaTrifasico(sistema)) return nombre;
  if (['V', 'I'].includes(variable)) return `${nombre} de línea`;
  if (['R', 'X', 'Z'].includes(variable)) return `${nombre} por fase`;
  return nombre.startsWith('P') ? `${nombre} total` : nombre;
}
