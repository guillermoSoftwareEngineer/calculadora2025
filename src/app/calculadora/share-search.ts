import { magnitudesDe } from './busqueda';
import { TipoCarga } from './equations';
import { conParametros, esBusqueda, leerNumero, leerParametros, nombreEnEnlace, repetido } from './share-state';
import { systems } from './sistemas';
import { eligeUnidad, unidadesDe, unidadesIniciales } from './variables';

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
  if (!esBusqueda(address)) return null;
  const params = leerParametros(address);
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
