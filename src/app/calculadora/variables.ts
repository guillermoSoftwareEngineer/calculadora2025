/*
 * Magnitudes de los catálogos. P, S y Q están en W, VA y VAr; las que llevan subíndice
 * (P_kW, S_kVA, Q_kVAr) son las mismas magnitudes expresadas en kilounidades.
 */
interface Magnitud { nombre: string; unidad: string; menu?: string }

const MAGNITUDES: Record<string, Magnitud> = {
  V: { nombre: 'Voltaje', unidad: 'V' },
  I: { nombre: 'Corriente', unidad: 'A' },
  R: { nombre: 'Resistencia', unidad: 'Ω' },
  X: { nombre: 'Reactancia', unidad: 'Ω' },
  Z: { nombre: 'Impedancia', unidad: 'Ω' },
  XL: { nombre: 'Reactancia inductiva', unidad: 'Ω' },
  XC: { nombre: 'Reactancia capacitiva', unidad: 'Ω' },
  P: { nombre: 'Potencia activa', unidad: 'W', menu: 'Potencia activa (P) en W' },
  S: { nombre: 'Potencia aparente', unidad: 'VA', menu: 'Potencia aparente (S) en VA' },
  Q: { nombre: 'Potencia reactiva', unidad: 'VAr', menu: 'Potencia reactiva (Q) en VAr' },
  P_kW: { nombre: 'Potencia activa', unidad: 'kW', menu: 'Potencia activa (P) en kW' },
  S_kVA: { nombre: 'Potencia aparente', unidad: 'kVA', menu: 'Potencia aparente (S) en kVA' },
  Q_kVAr: { nombre: 'Potencia reactiva', unidad: 'kVAr', menu: 'Potencia reactiva (Q) en kVAr' },
  f: { nombre: 'Frecuencia', unidad: 'Hz' },
  L: { nombre: 'Inductancia', unidad: 'H' },
  C: { nombre: 'Capacitancia', unidad: 'F' },
  'ω': { nombre: 'Velocidad angular', unidad: 'rad/s' },
  'cos(φ)': { nombre: 'Factor de potencia', unidad: '', menu: 'Factor de potencia (cos φ)' },
  'sen(φ)': { nombre: 'Seno de φ', unidad: '', menu: 'Seno de φ' },
  'tan(φ)': { nombre: 'Tangente de φ', unidad: '', menu: 'Tangente de φ' }
};

/** Símbolo sin la unidad: P_kW → P. */
export const simbolo = (variable: string): string => variable.split('_')[0];
export const nombreDe = (variable: string): string => MAGNITUDES[variable]?.nombre ?? variable;
/** Unidad de la magnitud; vacía si no tiene. */
export const unidadDe = (variable: string): string => MAGNITUDES[variable]?.unidad ?? '';
/** Texto del menú de variables, p. ej. «Voltaje (V)». */
export const etiquetaMenu = (variable: string): string => MAGNITUDES[variable]?.menu ?? `${nombreDe(variable)} (${variable})`;
