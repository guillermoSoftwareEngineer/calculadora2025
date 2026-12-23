import { Equation, EquationCatalog, TipoCarga, monofasicoEquations, trifasicoEquations, acMonofasicoEquations, acVelocidadEquations, acGeneralEquations } from './equations';
import { magnitudesDe } from './busqueda';
import { eligeUnidad, unidadDe, unidadesDe, unidadesIniciales } from './variables';

export const systems: Record<string, { label: string; catalog: EquationCatalog }> = {
  mono: { label: 'Sistemas monofásicos', catalog: monofasicoEquations },
  tri: { label: 'Sistemas trifásicos', catalog: trifasicoEquations },
  ac: { label: 'Análisis AC monofásico', catalog: acMonofasicoEquations },
  rlc: { label: 'Análisis AC reactancia', catalog: acVelocidadEquations },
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

const NUMERO = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
function leerNumero(texto: string | null): number | null {
  return texto !== null && NUMERO.test(texto) && Number.isFinite(Number(texto)) ? Number(texto) : null;
}
function leerParametros(address: string): URLSearchParams {
  const url = new URL(address);
  return new URLSearchParams(url.hash.includes('?') ? url.hash.slice(url.hash.indexOf('?') + 1) : url.search);
}
function repetido(params: URLSearchParams): boolean {
  let hay = false;
  params.forEach((_, key) => { hay ||= params.getAll(key).length !== 1; });
  return hay;
}
const conParametros = (base: string, params: URLSearchParams): string => {
  const url = new URL(base);
  url.search = params.toString();
  url.hash = '';
  return url.href;
};
/** Nombre del dato en el enlace. Si se puede elegir la unidad, el nombre la indica. */
const nombreEnEnlace = (variable: string, unidad: string) => eligeUnidad(variable) ? aliasDeUnidad[unidad] : aliases[variable];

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
    params.set(nombreEnEnlace(variable, state.unidades[variable]), String(state.inputs[variable]));
  }
  if (eligeUnidad(state.target)) params.set('u', state.unidades[state.target]);
  if (state.equation.signoPorCarga) params.set('carga', state.carga ?? 'inductiva');
  return conParametros(base, params);
}

export function decodeCalculation(address: string): SharedCalculation | null {
  const params = leerParametros(address);
  if (!params.has('calc')) return null;
  const invalid = () => new Error('El enlace de cálculo está incompleto o no es compatible. Selecciona una fórmula y vuelve a introducir los datos.');
  if (params.toString().length > 4096 || params.get('calc') !== '1' || repetido(params)) throw invalid();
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
    const numero = leerNumero(params.get(alias));
    if (numero === null) throw invalid();
    inputs[variable] = numero;
  }
  const carga = params.get('carga') ?? 'inductiva';
  if (carga !== 'inductiva' && carga !== 'capacitiva') throw invalid();
  return { system: system.label, target, equation, inputs, unidades, ...(equation.signoPorCarga && { carga }), decimals: Number(decimalText) };
}

/** Una búsqueda por datos. No guarda resultados: al abrir el enlace se vuelven a calcular. */
export interface SharedSearch {
  system: string;
  inputs: Record<string, number>;
  /** Unidades de los datos y de los resultados. */
  unidades: Record<string, string>;
  carga: TipoCarga;
  decimals: number;
}

export function encodeSearch(base: string, state: SharedSearch): string {
  const entry = Object.entries(systems).find(([, system]) => system.label === state.system);
  if (!entry) throw new Error('Sistema desconocido.');
  const params = new URLSearchParams({ buscar: '1', s: entry[0], d: String(state.decimals) });
  for (const [variable, valor] of Object.entries(state.inputs)) params.set(nombreEnEnlace(variable, state.unidades[variable]), String(valor));
  // Solo las unidades de resultado que no son las de siempre: `u=kW,kVAr`.
  const iniciales = unidadesIniciales();
  const otras = Object.keys(iniciales).filter(v => !(v in state.inputs) && state.unidades[v] !== iniciales[v]).map(v => state.unidades[v]);
  if (otras.length) params.set('u', otras.join(','));
  if (state.carga === 'capacitiva') params.set('carga', state.carga);
  return conParametros(base, params);
}

export function decodeSearch(address: string): SharedSearch | null {
  const params = leerParametros(address);
  if (!params.has('buscar') || params.has('calc')) return null;
  const invalid = () => new Error('El enlace de la búsqueda está incompleto o no es compatible. Marca tus datos y vuelve a escribirlos.');
  const key = params.get('s') ?? '';
  if (params.toString().length > 4096 || params.get('buscar') !== '1' || repetido(params) || !Object.hasOwn(systems, key)) throw invalid();
  const { label, catalog } = systems[key];
  const decimalText = params.get('d') ?? '2';
  const carga = params.get('carga') ?? 'inductiva';
  if (!/^[0-6]$/.test(decimalText) || (carga !== 'inductiva' && carga !== 'capacitiva')) throw invalid();

  const inputs: Record<string, number> = {};
  const unidades = unidadesIniciales();
  for (const unidad of (params.get('u') ?? '').split(',').filter(Boolean)) {
    const variable = Object.keys(unidades).find(v => unidadesDe(v).includes(unidad));
    if (!variable) throw invalid();
    unidades[variable] = unidad;
  }
  for (const variable of magnitudesDe(catalog, Object.keys(catalog))) {
    const presentes = unidadesDe(variable).filter(unidad => params.has(nombreEnEnlace(variable, unidad)));
    if (presentes.length > 1) throw invalid();
    if (!presentes.length) continue;
    const numero = leerNumero(params.get(nombreEnEnlace(variable, presentes[0])));
    if (numero === null) throw invalid();
    inputs[variable] = numero;
    if (eligeUnidad(variable)) unidades[variable] = presentes[0];
  }
  if (!Object.keys(inputs).length) throw invalid();
  return { system: label, inputs, unidades, carga, decimals: Number(decimalText) };
}
