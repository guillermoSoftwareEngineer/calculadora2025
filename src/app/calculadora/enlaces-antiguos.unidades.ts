/*
 * Unidad que mostraba la versión publicada según el `target` del enlace. Copiada de asignarUnidad()
 * en main (b19fd28); el único cambio es la escritura de kVAR, que ahora es kVAr.
 */
const UNIDADES: Record<string, string> = {
  Vatios: 'W', W: 'W', Potencia: 'W', KW: 'kW', VA: 'VA', KVA: 'kVA', KVAR: 'kVAr',
  Resistencia: 'Ω', R: 'Ω', X: 'Ω', 'Impedancia (Z)': 'Ω', 'Reactancia Inductiva (XL)': 'Ω', 'Reactancia Capacitiva (XC)': 'Ω',
  Corriente: 'A', I: 'A', Voltaje: 'V', V: 'V', 'Frecuencia Angular (ω)': 'rad/s'
};
export const unidadAntigua = (consulta: string): string => UNIDADES[new URLSearchParams(consulta).get('target')!] ?? '';
