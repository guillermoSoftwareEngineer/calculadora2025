import { TipoCarga } from './equations';

interface Base { id: string; texto: string; icono: string }
interface EjemploEcuacion extends Base {
  sistema: string;
  variable: string;
  /** Tal como está en el catálogo. */
  formula: string;
  datos: Record<string, number>;
  /** Solo las que no son las iniciales. */
  unidades?: Record<string, string>;
  carga?: TipoCarga;
}
interface EjemploBusqueda extends Base {
  /** Parámetros de un enlace de «Buscar por datos». */
  busqueda: string;
}
export type Ejemplo = EjemploEcuacion | EjemploBusqueda;

/** Ejemplos rápidos, en el orden del menú de sistemas. El de «Buscar por datos» es el de AC monofásico. */
export const EJEMPLOS: Ejemplo[] = [
  { id: 'monofasico-residencial', texto: 'Carga Monofásica 120V (10Ω)', icono: 'fa-plug',
    sistema: 'Sistemas monofásicos', variable: 'I', formula: 'I = V / R', datos: { V: 120, R: 10 } },
  { id: 'trifasico-resistivo', texto: 'Carga Trifásica Resistiva 220V (10A)', icono: 'fa-bolt',
    sistema: 'Sistemas trifásicos', variable: 'P', formula: 'P = V * I * sqrt(3)', datos: { V: 220, I: 10 } },
  // Kuphaldt, Lessons in Electric Circuits, vol. II, cap. 11: 60 Ω y 60,319 Ω a 120 V.
  { id: 'buscar-kuphaldt', texto: 'Buscar por Datos: AC Monofásico (V, I, R y X)', icono: 'fa-magnifying-glass',
    busqueda: 'buscar=1&s=ac&d=2&v=120&i=1.41&r=60&x=60.319' },
  { id: 'velocidad-red', texto: 'AC Reactancia: ω (60Hz)', icono: 'fa-wave-square',
    sistema: 'Análisis AC reactancia', variable: 'ω', formula: 'ω = 2 * π * f', datos: { f: 60 } },
  { id: 'reactancia-inductiva', texto: 'AC Reactancia: XL (60Hz, 50mH)', icono: 'fa-microchip',
    sistema: 'Análisis AC reactancia', variable: 'XL', formula: 'XL = 2 * π * f * L', datos: { f: 60, L: 50 } },
  { id: 'trifasico-capacitivo', texto: 'AC Trifásico Capacitivo (2,4kW y 3kVA)', icono: 'fa-car-battery',
    sistema: 'Análisis AC trifásico', variable: 'Q', formula: 'Q = sqrt(S² - P²)', datos: { S: 3, P: 2.4 },
    unidades: { P: 'kW', S: 'kVA', Q: 'kVAr' }, carga: 'capacitiva' }
];
