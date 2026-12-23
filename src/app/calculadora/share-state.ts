import { Equation, EquationCatalog, TipoCarga, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { eligeUnidad, unidadDe, unidadesDe } from './variables';

const systems: Record<string, { label: string; catalog: EquationCatalog }> = {
  mono: { label: 'Sistemas monofásicos', catalog: monofasicoEquations },
  tri: { label: 'Sistemas trifásicos', catalog: trifasicoEquations },
  ac: { label: 'Análisis AC monofásico', catalog: acMonofasicoEquations },
  rlc: { label: 'Análisis AC velocidad angular', catalog: acVelocidadEquations },
  general: { label: 'Análisis AC trifásico', catalog: acGeneralEquations }
};
// Nombres de los datos en el enlace. No cambiarlos: los usan los enlaces ya compartidos.
const aliases: Record<string, string> = {
  V: 'v', I: 'i', R: 'r', X: 'x', Z: 'z',
  f: 'f', XL: 'xl', XC: 'xc', 'ω': 'omega',
  'cos(φ)': 'fp', 'sen(φ)': 'sin', 'tan(φ)': 'tan'
};
// Si se puede elegir la unidad, el nombre la indica: `w=1500` son vatios y `kw=1.5`, kilovatios.
// `l` y `c` siguen siendo henrios y faradios, como en los enlaces antiguos.
const aliasDeUnidad: Record<string, string> = { W: 'w', kW: 'kw', VA: 'va', kVA: 'kva', VAr: 'var', kVAr: 'kvar', H: 'l', mH: 'mh', F: 'c', 'µF': 'uf' };

// Los enlaces compartidos antes de usar P, S y Q llevan los nombres antiguos en `target` y `eq`.
// En KW, KVA y KVAR el nombre decía también la unidad del resultado.
const variablesAntiguas: Record<string, string> = { W: 'P', VA: 'S', VAR: 'Q', kW: 'P', kVA: 'S', kVAR: 'Q' };
const unidadesAntiguas: Record<string, string> = { KW: 'kW', KVA: 'kVA', KVAR: 'kVAr' };
const objetivosAntiguos: Record<string, string> = {
  W: 'P', VA: 'S', KW: 'P', KVA: 'S', KVAR: 'Q',
  Vatios: 'P', Potencia: 'P', Resistencia: 'R', Corriente: 'I', Voltaje: 'V', 'coseno de φ': 'cos(φ)',
  'Frecuencia Angular (ω)': 'ω', 'Reactancia Inductiva (XL)': 'XL', 'Reactancia Capacitiva (XC)': 'XC', 'Impedancia (Z)': 'Z'
};
const actualizarObjetivo = (target: string) => Object.hasOwn(objetivosAntiguos, target) ? objetivosAntiguos[target] : target;
/** Cambia los nombres y quita el factor 1000: ahora lo aplica la unidad elegida. */
const actualizarFormula = (formula: string) => formula
  .replace(/\b(?:kVAR|kVA|kW|VAR|VA|W)\b/g, nombre => variablesAntiguas[nombre])
  .replace(/ \/ 1000$|\b1000 \* /, '');

export interface SharedCalculation {
  system: string;
  target: string;
  equation: Equation;
  /** Datos tal como se escribieron, en la unidad de `unidades`. */
  inputs: Record<string, number>;
  /** Unidad de cada magnitud que la deja elegir, incluido el resultado. */
  unidades: Record<string, string>;
  /** Solo en las ecuaciones cuyo signo depende del tipo de carga. */
  carga?: TipoCarga;
  decimals: number;
}

export function encodeCalculation(base: string, state: SharedCalculation): string {
  const entry = Object.entries(systems).find(([, system]) => system.label === state.system);
  if (!entry || !entry[1].catalog[state.target]?.includes(state.equation)) throw new Error('Fórmula desconocida.');
  const params = new URLSearchParams({ calc: '1', s: entry[0], target: state.target, eq: state.equation.formula, d: String(state.decimals) });
  for (const variable of state.equation.variables) {
    if (!Number.isFinite(state.inputs[variable])) throw new Error('Faltan datos para compartir.');
    params.set(eligeUnidad(variable) ? aliasDeUnidad[state.unidades[variable]] : aliases[variable], String(state.inputs[variable]));
  }
  if (eligeUnidad(state.target)) params.set('u', state.unidades[state.target]);
  if (state.equation.signoPorCarga) params.set('carga', state.carga ?? 'inductiva');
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
  const objetivo = params.get('target') ?? '';
  const target = actualizarObjetivo(objetivo);
  if (!Object.hasOwn(system.catalog, target)) throw invalid();
  const formula = actualizarFormula(params.get('eq') ?? '');
  const equation = system.catalog[target].find(item => item.formula === formula);
  if (!equation) throw invalid();
  const decimalText = params.get('d') ?? '2';
  if (!/^[0-6]$/.test(decimalText)) throw invalid();
  const inputs: Record<string, number> = {};
  const unidades: Record<string, string> = {};
  if (eligeUnidad(target)) {
    unidades[target] = params.get('u') ?? unidadesAntiguas[objetivo] ?? unidadDe(target);
    if (!unidadesDe(target).includes(unidades[target])) throw invalid();
  }
  for (const variable of equation.variables) {
    let alias = aliases[variable];
    if (eligeUnidad(variable)) {
      const presentes = unidadesDe(variable).filter(unidad => params.has(aliasDeUnidad[unidad]));
      if (presentes.length !== 1) throw invalid();
      unidades[variable] = presentes[0];
      alias = aliasDeUnidad[presentes[0]];
    }
    const raw = params.get(alias) ?? '';
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(Number(raw))) throw invalid();
    inputs[variable] = Number(raw);
  }
  const carga = params.get('carga') ?? 'inductiva';
  if (carga !== 'inductiva' && carga !== 'capacitiva') throw invalid();
  return { system: system.label, target, equation, inputs, unidades, ...(equation.signoPorCarga && { carga }), decimals: Number(decimalText) };
}
