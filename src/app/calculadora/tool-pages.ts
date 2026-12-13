export interface ToolPage {
  path: string; title: string; description: string; convention: string; formula: string; latex: string; example: string;
  system: string; target: string; equationIndex: number; inputs: Record<string, number>;
}
export const TOOL_PAGES: ToolPage[] = [
  { path: 'monofasico', title: 'Calculadora monofásica',
    description: 'Calcula potencia, corriente, voltaje y resistencia de una carga monofásica resistiva con valores RMS.',
    convention: 'Carga resistiva con cos φ = 1. V es la tensión sobre la carga, I su corriente y R su resistencia.',
    formula: 'P = V²/R = I²R = VI', latex: String.raw`P = \frac{V^2}{R} = I^2 R = V I`, example: 'Con 120 V y 10 Ω: I = 120/10 = 12 A; P = 120²/10 = 1.440 W.',
    system: 'Sistemas monofásicos', target: 'Vatios', equationIndex: 0, inputs: { V: 120, R: 10 } },
  { path: 'potencia-trifasica', title: 'Calculadora de potencia trifásica',
    description: 'Calcula la potencia total de una carga trifásica resistiva en estrella equilibrada a partir de tensión y corriente de línea.',
    convention: 'V de línea, I de línea y R por fase. Este módulo supone cos φ = 1; para cargas con desfase usa Análisis AC trifásico.',
    formula: 'P = √3 VI = 3I²R = V²/R', latex: String.raw`P = \sqrt{3}\,V I = 3 I^2 R = \frac{V^2}{R}`, example: 'Con 220 V de línea y 10 A: P = √3 × 220 × 10 = 3.810,51 W.',
    system: 'Sistemas trifásicos', target: 'Vatios', equationIndex: 0, inputs: { V: 220, I: 10 } },
  { path: 'factor-de-potencia', title: 'Calculadora de factor de potencia',
    description: 'Calcula cos φ a partir de potencia activa y aparente en un circuito AC sinusoidal monofásico equivalente.',
    convention: 'P en W y S en VA sobre la misma carga. En régimen sinusoidal el factor de potencia coincide con cos φ; no se modelan armónicos.',
    formula: 'cos φ = P/S', latex: String.raw`\cos\varphi = \frac{P}{S}`, example: 'Con P = 800 W y S = 1.000 VA: cos φ = 800/1.000 = 0,8, sin unidad.',
    system: 'Análisis AC coseno de φ', target: 'coseno de φ', equationIndex: 1, inputs: { W: 800, VA: 1000 } },
  { path: 'impedancia', title: 'Calculadora de impedancia y reactancias',
    description: 'Calcula el módulo de la impedancia de un circuito RLC serie, su frecuencia angular y sus reactancias inductiva y capacitiva.',
    convention: 'R, XL y XC en ohmios; XL y XC son magnitudes no negativas. El resultado es |Z|, no un fasor complejo. L en H y C en F.',
    formula: '|Z| = √(R² + (XL − XC)²)', latex: String.raw`|Z| = \sqrt{R^2 + \left(X_L - X_C\right)^2}`, example: 'Con R = 3 Ω, XL = 9 Ω y XC = 5 Ω: |Z| = √(9 + 16) = 5 Ω.',
    system: 'Análisis AC velocidad angular', target: 'Impedancia (Z)', equationIndex: 0, inputs: { R: 3, XL: 9, XC: 5 } },
  { path: 'analisis-ac', title: 'Calculadora de análisis AC trifásico',
    description: 'Calcula potencia activa, reactiva y aparente en estrella equilibrada con factor de potencia y magnitudes por fase.',
    convention: 'V de línea, I de línea y R/X/Z por fase. Potencias totales; X y Q positivos para cargas inductivas y negativos para capacitivas.',
    formula: 'P = √3 VI cos φ; Q = √3 VI sen φ; S = √3 VI',
    latex: String.raw`{P = \sqrt{3}\,V I\cos\varphi;}\allowbreak\; {Q = \sqrt{3}\,V I\operatorname{sen}\varphi;}\allowbreak\; {S = \sqrt{3}\,V I}`, example: 'Con 220 V, 15 A y cos φ = 0,9: P = √3 × 220 × 15 × 0,9 = 5.144,19 W.',
    system: 'Análisis AC trifásico', target: 'W', equationIndex: 0, inputs: { V: 220, I: 15, 'cos(φ)': 0.9 } }
];
export const SITE_URL = 'https://guillermosoftwareengineer.github.io/calculadora2025/';
