import { Equation, EquationCatalog, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';

const systems: Record<string, { label: string; catalog: EquationCatalog }> = {
  mono: { label: 'Sistemas monofásicos', catalog: monofasicoEquations },
  tri: { label: 'Sistemas trifásicos', catalog: trifasicoEquations },
  ac: { label: 'Análisis AC coseno de φ', catalog: acMonofasicoEquations },
  rlc: { label: 'Análisis AC velocidad angular', catalog: acVelocidadEquations },
  general: { label: 'Análisis AC trifásico', catalog: acGeneralEquations }
};
// Nombres de los datos en el enlace. No cambiarlos: los usan los enlaces ya compartidos.
const aliases: Record<string, string> = {
  V: 'v', I: 'i', R: 'r', P: 'w', S: 'va', Q: 'var',
  P_kW: 'kw', S_kVA: 'kva', Q_kVAr: 'kvar', X: 'x', Z: 'z',
  f: 'f', L: 'l', C: 'c', XL: 'xl', XC: 'xc', 'ω': 'omega',
  'cos(φ)': 'fp', 'sen(φ)': 'sin', 'tan(φ)': 'tan'
};

// Los enlaces compartidos antes de usar P, S y Q llevan los nombres antiguos en `target` y `eq`.
const variablesAntiguas: Record<string, string> = { W: 'P', VA: 'S', VAR: 'Q', kW: 'P_kW', kVA: 'S_kVA', kVAR: 'Q_kVAr' };
const objetivosAntiguos: Record<string, string> = {
  ...variablesAntiguas, KW: 'P_kW', KVA: 'S_kVA', KVAR: 'Q_kVAr',
  Vatios: 'P', Potencia: 'P', Resistencia: 'R', Corriente: 'I', Voltaje: 'V', 'coseno de φ': 'cos(φ)',
  'Frecuencia Angular (ω)': 'ω', 'Reactancia Inductiva (XL)': 'XL', 'Reactancia Capacitiva (XC)': 'XC', 'Impedancia (Z)': 'Z'
};
const actualizarObjetivo = (target: string) => Object.hasOwn(objetivosAntiguos, target) ? objetivosAntiguos[target] : target;
const actualizarFormula = (formula: string) => formula.replace(/\b(?:kVAR|kVA|kW|VAR|VA|W)\b/g, nombre => variablesAntiguas[nombre]);

export interface SharedCalculation {
  system: string;
  target: string;
  equation: Equation;
  inputs: Record<string, number>;
  decimals: number;
}

export function encodeCalculation(base: string, state: SharedCalculation): string {
  const entry = Object.entries(systems).find(([, system]) => system.label === state.system);
  if (!entry || !entry[1].catalog[state.target]?.includes(state.equation)) throw new Error('Fórmula desconocida.');
  const params = new URLSearchParams({ calc: '1', s: entry[0], target: state.target, eq: state.equation.formula, d: String(state.decimals) });
  for (const variable of state.equation.variables) {
    if (!Number.isFinite(state.inputs[variable])) throw new Error('Faltan datos para compartir.');
    params.set(aliases[variable], String(state.inputs[variable]));
  }
  const url = new URL(base);
  url.search = params.toString();
  url.hash = '';
  return url.href;
}

export function decodeCalculation(address: string): SharedCalculation | null {
  const url = new URL(address);
  const query = url.hash.includes('?') ? url.hash.slice(url.hash.indexOf('?') + 1) : url.search;
  const params = new URLSearchParams(query);
  if (!params.has('calc')) return null;
  const invalid = () => new Error('El enlace de cálculo está incompleto o no es compatible. Selecciona una fórmula y vuelve a introducir los datos.');
  if (query.length > 4096 || params.get('calc') !== '1') throw invalid();
  params.forEach((_, key) => { if (params.getAll(key).length !== 1) throw invalid(); });
  const key = params.get('s') ?? '';
  if (!Object.hasOwn(systems, key)) throw invalid();
  const system = systems[key];
  const target = actualizarObjetivo(params.get('target') ?? '');
  if (!Object.hasOwn(system.catalog, target)) throw invalid();
  const formula = actualizarFormula(params.get('eq') ?? '');
  const equation = system.catalog[target].find(item => item.formula === formula);
  if (!equation) throw invalid();
  const decimalText = params.get('d') ?? '2';
  if (!/^[0-6]$/.test(decimalText)) throw invalid();
  const inputs: Record<string, number> = {};
  for (const variable of equation.variables) {
    const raw = params.get(aliases[variable]) ?? '';
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(Number(raw))) throw invalid();
    inputs[variable] = Number(raw);
  }
  return { system: system.label, target, equation, inputs, decimals: Number(decimalText) };
}
