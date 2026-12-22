/*
 * Magnitudes de los catálogos. Las ecuaciones calculan siempre en estas unidades;
 * kW, kVA y kVAr solo se usan para escribir los datos y mostrar el resultado.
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
  P: { nombre: 'Potencia activa', unidad: 'W' },
  S: { nombre: 'Potencia aparente', unidad: 'VA' },
  Q: { nombre: 'Potencia reactiva', unidad: 'VAr' },
  f: { nombre: 'Frecuencia', unidad: 'Hz' },
  L: { nombre: 'Inductancia', unidad: 'H' },
  C: { nombre: 'Capacitancia', unidad: 'F' },
  'ω': { nombre: 'Velocidad angular', unidad: 'rad/s' },
  'cos(φ)': { nombre: 'Factor de potencia', unidad: '', menu: 'Factor de potencia (cos φ)' },
  'sen(φ)': { nombre: 'Seno de φ', unidad: '', menu: 'Seno de φ' },
  'tan(φ)': { nombre: 'Tangente de φ', unidad: '', menu: 'Tangente de φ' }
};

export const nombreDe = (variable: string): string => MAGNITUDES[variable]?.nombre ?? variable;
/** Unidad en la que calcula el catálogo; vacía si la magnitud no tiene. */
export const unidadDe = (variable: string): string => MAGNITUDES[variable]?.unidad ?? '';
/** Texto del menú de variables, p. ej. «Voltaje (V)». */
export const etiquetaMenu = (variable: string): string => MAGNITUDES[variable]?.menu ?? `${nombreDe(variable)} (${variable})`;

/** Solo las potencias dejan elegir unidad: W o kW, VA o kVA, VAr o kVAr. */
export const esPotencia = (variable: string): boolean => ['P', 'S', 'Q'].includes(variable);
export const unidadesDe = (variable: string): string[] =>
  esPotencia(variable) ? [unidadDe(variable), `k${unidadDe(variable)}`] : [unidadDe(variable)];
/** Cuántas unidades base hay en una unidad: 1000 en kW, kVA y kVAr. */
export const factorDe = (unidad: string): number => ['kW', 'kVA', 'kVAr'].includes(unidad) ? 1000 : 1;

/**
 * Pasa los datos escritos a W, VA y VAr, que es como calculan las ecuaciones.
 * Se redondea a 15 cifras porque 1,001 × 1000 da 1000,9999999999999 en el computador.
 */
export function aUnidadBase<T extends number | null>(datos: Record<string, T>, unidades: Record<string, string>): Record<string, T> {
  return Object.fromEntries(Object.entries(datos).map(([v, valor]) =>
    [v, (typeof valor === 'number' ? Number((valor * factorDe(unidades[v] ?? '')).toPrecision(15)) : valor) as T]));
}
