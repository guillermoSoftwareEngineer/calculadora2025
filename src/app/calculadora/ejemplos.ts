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

/** El espacio entre número y unidad es de no separación (\u00a0). Ejemplos rápidos, en el orden del menú de sistemas. El de «Buscar por datos» es el de AC monofásico. */
export const EJEMPLOS: Ejemplo[] = [
  { id: 'monofasico-residencial', texto: 'Carga Monofásica 120\u00a0V (10\u00a0Ω)', icono: 'fa-plug',
    sistema: 'Sistemas monofásicos', variable: 'I', formula: 'I = V / R', datos: { V: 120, R: 10 } },
  { id: 'trifasico-resistivo', texto: 'Carga Trifásica Resistiva 220\u00a0V (10\u00a0A)', icono: 'fa-bolt',
    sistema: 'Sistemas trifásicos', variable: 'P', formula: 'P = V * I * sqrt(3)', datos: { V: 220, I: 10 } },
  // Kuphaldt, Lessons in Electric Circuits, vol. II, cap. 11: 60 Ω y 60,319 Ω a 120 V.
  { id: 'buscar-kuphaldt', texto: 'Buscar por datos: AC Monofásico (V, I, R y X)', icono: 'fa-magnifying-glass',
    busqueda: 'buscar=1&s=ac&d=2&v=120&i=1.41&r=60&x=60.319' },
  { id: 'velocidad-red', texto: 'AC Reactancia: ω (60\u00a0Hz)', icono: 'fa-wave-square',
    sistema: 'Análisis AC reactancia', variable: 'ω', formula: 'ω = 2 * π * f', datos: { f: 60 } },
  { id: 'reactancia-inductiva', texto: 'AC Reactancia: XL (60\u00a0Hz, 50\u00a0mH)', icono: 'fa-microchip',
    sistema: 'Análisis AC reactancia', variable: 'XL', formula: 'XL = 2 * π * f * L', datos: { f: 60, L: 50 } },
  { id: 'trifasico-capacitivo', texto: 'AC Trifásico Capacitivo (2,4\u00a0kW y 3\u00a0kVA)', icono: 'fa-car-battery',
    sistema: 'Análisis AC trifásico', variable: 'Q', formula: 'Q = sqrt(S² - P²)', datos: { S: 3, P: 2.4 },
    unidades: { P: 'kW', S: 'kVA', Q: 'kVAr' }, carga: 'capacitiva' }
];
