export interface Lamina {
  titulo: string;
  resumen: string;
  archivo: string;
}

/** Medidas de los SVG, para reservar su espacio y calcular la ampliación. */
export const ANCHO_LAMINA = 2800;
export const ALTO_LAMINA = 1900;

export const LAMINAS: Lamina[] = [
  { titulo: 'Lámina 1: fórmulas eléctricas', archivo: 'assets/laminas/formulas-electricas-1.svg',
    resumen: 'Corriente continua, alterna monofásica y trifásica, triángulo de potencias, reactancia e impedancia.' },
  { titulo: 'Lámina 2: trifásico con impedancia', archivo: 'assets/laminas/formulas-electricas-2.svg',
    resumen: 'Las 53 fórmulas de una carga equilibrada en estrella, con las condiciones en que valen.' }
];
