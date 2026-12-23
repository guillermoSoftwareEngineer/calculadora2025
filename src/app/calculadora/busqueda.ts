import { Equation, EquationCatalog, TipoCarga, aplicarCarga, formulaAplicada } from './equations';
import { ErrorDatos, calcularValidado, llevaSigno, validarDatos } from './validaciones';
import { aUnidadBase, unidadesIniciales } from './variables';

/*
 * Búsqueda por datos: con lo que se conoce, calcula todas las variables que salen con una sola
 * fórmula. No encadena: un resultado nunca se usa como dato de otra fórmula.
 */
type Datos = Record<string, number>;

/** Error que se admite en cada dato, por redondeo o lectura, antes de decir que dos fórmulas chocan. */
export const MARGEN_DATO = 0.01;

export interface Hallazgo {
  variable: string;
  /** En la unidad base: W, VA, VAr, H, F… */
  valor: number;
  formula: string;
  /** Otras fórmulas que llegan al mismo valor. */
  coinciden: string[];
}
export interface Choque {
  variable: string;
  /** Valor escrito por el usuario, si la variable es uno de los datos. */
  escrito?: number;
  valores: { formula: string; valor: number }[];
  /** Explicación cuando la fórmula da un valor imposible, como cos φ = 2. */
  mensaje?: string;
}
export interface ResultadoBusqueda {
  hallazgos: Hallazgo[];
  choques: Choque[];
  /** Variables que tienen fórmula pero no se pueden calcular con esos valores, y por qué. */
  avisos: string[];
  /** Tipo de carga usado: sale del signo de los datos o, si no se conoce, del que eligió el usuario. */
  carga: TipoCarga;
}

/** Todas las magnitudes del sistema: las que se calculan y las que solo son dato, como R en reactancia. */
export function magnitudesDe(catalogo: EquationCatalog, orden: string[]): string[] {
  return [...new Set([...orden, ...Object.values(catalogo).flat().flatMap(e => e.variables)])];
}

const aplicables = (catalogo: EquationCatalog, conocidas: string[]): [string, Equation][] =>
  Object.entries(catalogo).flatMap(([objetivo, ecuaciones]) =>
    ecuaciones.filter(e => e.variables.every(v => conocidas.includes(v))).map((e): [string, Equation] => [objetivo, e]));

/** Hay que preguntar el tipo de carga si una raíz pierde el signo y ningún otro dato lo da. */
export function pideCarga(catalogo: EquationCatalog, conocidas: string[]): boolean {
  const posibles = aplicables(catalogo, conocidas);
  return posibles.some(([, e]) => e.signoPorCarga) && !conocidas.some(llevaSigno)
    && !posibles.some(([objetivo, e]) => llevaSigno(objetivo) && !e.signoPorCarga);
}

/**
 * Dos formas de llegar a la misma variable chocan si su diferencia no se explica con un error de
 * MARGEN_DATO en cada dato. Así la tolerancia crece en las fórmulas sensibles: √(S² − P²) con P
 * casi igual a S cambia mucho aunque P cambie poco.
 */
function chocan(una: (d: Datos) => number, otra: (d: Datos) => number, datos: Datos): boolean {
  const diferencia = (d: Datos) => una(d) - otra(d);
  const base = diferencia(datos);
  let tolerancia = 1e-9 * Math.max(Math.abs(una(datos)), Math.abs(otra(datos)));
  for (const v of Object.keys(datos)) {
    const cambios = [1 - MARGEN_DATO, 1 + MARGEN_DATO]
      .map(k => Math.abs(diferencia({ ...datos, [v]: datos[v] * k }) - base)).filter(Number.isFinite);
    tolerancia += Math.max(0, ...cambios);
  }
  return Math.abs(base) > tolerancia;
}

/** Datos en unidades base y ya validados. */
export function buscarPorDatos(catalogo: EquationCatalog, datos: Datos, cargaElegida: TipoCarga, nombrar: (v: string) => string): ResultadoBusqueda {
  const conocidas = Object.keys(datos);
  const posibles = aplicables(catalogo, conocidas);
  const signo = [
    ...conocidas.filter(llevaSigno).map(v => datos[v]),
    ...posibles.filter(([objetivo, e]) => llevaSigno(objetivo) && !e.signoPorCarga).map(([, e]) => e.compute(datos))
  ].find(valor => Number.isFinite(valor) && valor !== 0);
  const carga = signo === undefined ? cargaElegida : signo < 0 ? 'capacitiva' : 'inductiva';

  const hallazgos: Hallazgo[] = [];
  const choques: Choque[] = [];
  const avisos: string[] = [];
  const vistos = new Set<string>();

  for (const objetivo of Object.keys(catalogo)) {
    const candidatas = posibles.filter(([o]) => o === objetivo).map(([, ecuacion]) => {
      const calculo = calcularValidado(ecuacion, datos, nombrar);
      return { ecuacion, formula: formulaAplicada(ecuacion, carga), calculo,
        funcion: (d: Datos) => aplicarCarga(ecuacion, ecuacion.compute(d), carga),
        valor: 'valor' in calculo ? aplicarCarga(ecuacion, calculo.valor, carga) : NaN };
    });
    const validas = candidatas.filter(c => 'valor' in c.calculo);
    const conocida = conocidas.includes(objetivo);

    for (const { calculo } of candidatas) {
      if ('mensaje' in calculo && calculo.incompatible) {
        const clave = [...new Set([...calculo.variables, objetivo])].sort().join();
        if (!vistos.has(clave)) choques.push({ variable: objetivo, valores: [], mensaje: calculo.mensaje });
        vistos.add(clave);
      }
    }

    if (conocida) {
      // Un dato que las demás fórmulas contradicen. V = I·Z e I = V/Z son el mismo choque: se dice una vez.
      const contrarias = validas.filter(c => {
        if (!chocan(c.funcion, d => d[objetivo], datos)) return false;
        const clave = [...c.ecuacion.variables, objetivo].sort().join();
        return !vistos.has(clave) && !!vistos.add(clave);
      });
      if (contrarias.length) choques.push({ variable: objetivo, escrito: datos[objetivo], valores: contrarias.map(({ formula, valor }) => ({ formula, valor })) });
      continue;
    }

    const enChoque = validas.filter(a => validas.some(b => a !== b && chocan(a.funcion, b.funcion, datos)));
    if (enChoque.length) {
      choques.push({ variable: objetivo, valores: enChoque.map(({ formula, valor }) => ({ formula, valor })) });
    } else if (validas.length) {
      hallazgos.push({ variable: objetivo, valor: validas[0].valor, formula: validas[0].formula, coinciden: validas.slice(1).map(c => c.formula) });
    } else {
      const fallo = candidatas.map(c => c.calculo).find((c): c is ErrorDatos => 'mensaje' in c && !c.incompatible);
      if (fallo) avisos.push(`${nombrar(objetivo)}: ${fallo.mensaje}`);
    }
  }
  return { hallazgos, choques, avisos, carga };
}

/** Lo que el usuario marca y escribe en el modo «Buscar por datos». */
export class BusquedaPorDatos {
  marcadas: string[] = [];
  formulario: Record<string, number | null> = {};
  unidades = unidadesIniciales();
  carga: TipoCarga = 'inductiva';
  decimales = 2;
  resultado: ResultadoBusqueda | null = null;
  error: ErrorDatos | null = null;
  mensaje = '';
  enlace = '';

  constructor(public sistema: string) {}

  elegirSistema(sistema: string): void {
    if (sistema === this.sistema) return;
    this.sistema = sistema;
    this.limpiar();
  }

  limpiar(): void {
    this.marcadas = [];
    this.formulario = {};
    this.carga = 'inductiva';
    this.invalidar();
  }

  /** Marca o desmarca un dato. Al desmarcarlo se olvida su valor. */
  alternar(variable: string, orden: string[]): void {
    const puestas = this.marcadas.includes(variable) ? this.marcadas.filter(v => v !== variable) : [...this.marcadas, variable];
    this.marcadas = orden.filter(v => puestas.includes(v));
    if (!puestas.includes(variable)) delete this.formulario[variable];
    this.invalidar();
  }

  /** Un resultado calculado con otros datos no debe quedar a la vista. */
  invalidar(): void {
    this.resultado = null;
    this.error = null;
    this.mensaje = '';
    this.enlace = '';
  }

  buscar(catalogo: EquationCatalog, nombrar: (v: string) => string): void {
    this.invalidar();
    if (!this.marcadas.length) {
      this.error = { mensaje: 'Marca al menos un dato que conozcas.', variables: [] };
      return;
    }
    const datos = aUnidadBase(Object.fromEntries(this.marcadas.map(v => [v, this.formulario[v] ?? null])), this.unidades);
    this.error = validarDatos(this.marcadas, datos, nombrar);
    if (!this.error) this.resultado = buscarPorDatos(catalogo, datos as Datos, this.carga, nombrar);
  }
}
