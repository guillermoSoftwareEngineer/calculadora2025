/*
 * Magnitudes de los catálogos. Las ecuaciones calculan siempre en estas unidades;
 * kW, kVA, kVAr, mH y µF solo se usan para escribir los datos y mostrar el resultado.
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

export const esPotencia = (variable: string): boolean => ['P', 'S', 'Q'].includes(variable);

// Magnitudes que dejan elegir unidad. La primera es la que aparece al empezar.
const UNIDADES: Record<string, string[]> = { P: ['W', 'kW'], S: ['VA', 'kVA'], Q: ['VAr', 'kVAr'], L: ['mH', 'H'], C: ['µF', 'F'] };
export const unidadesDe = (variable: string): string[] => UNIDADES[variable] ?? [unidadDe(variable)];
export const eligeUnidad = (variable: string): boolean => variable in UNIDADES;
export const unidadesIniciales = (): Record<string, string> =>
  Object.fromEntries(Object.entries(UNIDADES).map(([variable, [primera]]) => [variable, primera]));

const FACTORES: Record<string, number> = { kW: 1000, kVA: 1000, kVAr: 1000, mH: 1e-3, 'µF': 1e-6 };
/** Cuántas unidades base hay en una unidad: 1000 en kW, 0,001 en mH. */
export const factorDe = (unidad: string): number => FACTORES[unidad] ?? 1;

/** Pasa a mayúsculas sin tocar las letras griegas: Φ, Ω y Μ son otros símbolos, no φ, ω y µ. */
export const mayusculas = (texto: string): string => texto.replace(/[a-záéíóúüñ]+/g, letras => letras.toUpperCase());

/**
 * Pasa los datos escritos a la unidad en que calculan las ecuaciones: W, VA, VAr, H y F.
 * Se redondea a 15 cifras porque 1,001 × 1000 da 1000,9999999999999 en el computador.
 */
export function aUnidadBase<T extends number | null>(datos: Record<string, T>, unidades: Record<string, string>): Record<string, T> {
  return Object.fromEntries(Object.entries(datos).map(([v, valor]) =>
    [v, (typeof valor === 'number' ? Number((valor * factorDe(unidades[v] ?? '')).toPrecision(15)) : valor) as T]));
}

/** Separa los subíndices para la plantilla: «Z_Δ = 3» → ['Z', 'Δ', ' = 3']. Los impares son subíndices. */
export const conSubindices = (texto: string): string[] => texto.split(/_(.)/);
