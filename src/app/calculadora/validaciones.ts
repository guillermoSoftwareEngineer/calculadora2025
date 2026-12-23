import type { Equation } from './equations';
import { formatearDato } from './numero-co';

/** Error de cálculo: el mensaje para el usuario y las variables que debe revisar. */
export interface ErrorDatos {
  mensaje: string;
  variables: string[];
  /** Los datos se contradicen entre sí; si falta, solo falla esta ecuación. */
  incompatible?: true;
}
type Datos = Record<string, number>;
type Nombrar = (variable: string) => string;

// Positivos en cargas inductivas y negativos en capacitivas.
const CON_SIGNO = ['X', 'Q', 'sen(φ)', 'tan(φ)'];
export const llevaSigno = (variable: string): boolean => CON_SIGNO.includes(variable);
const PARTE_Y_TOTAL = [['P', 'S'], ['Q', 'S'], ['R', 'Z'], ['X', 'Z']];
const MARGEN_ANGULO = 0.02;    // 2 %: admite cos, sen y tan redondeados por el usuario
const MARGEN_REDONDEO = 1e-9;  // error propio de los decimales del computador

/** Revisa los datos antes de calcular, con las potencias ya en W, VA y VAr. Devuelve el primer problema, o null si son compatibles. */
export function validarDatos(variables: string[], datos: Record<string, number | null>, nombrar: Nombrar): ErrorDatos | null {
  const error = (mensaje: string, ...culpables: string[]): ErrorDatos => ({ mensaje, variables: culpables });

  for (const v of variables) {
    if (datos[v] == null || !Number.isFinite(datos[v])) {
      return error(`Escribe un número en ${nombrar(v)}. Ejemplo de formato: 3.810,51.`, v);
    }
  }
  const d = datos as Datos;
  const tiene = (...nombres: string[]) => nombres.every(n => variables.includes(n));

  for (const v of variables) {
    if (!llevaSigno(v) && d[v] < 0) return error(`${nombrar(v)} no puede tener un valor negativo.`, v);
    if (v === 'cos(φ)' && d[v] > 1) return error(`${nombrar(v)} debe estar entre 0 y 1.`, v);
    if (v === 'sen(φ)' && Math.abs(d[v]) > 1) return error(`${nombrar(v)} debe estar entre −1 y 1.`, v);
  }

  for (const [parte, total] of PARTE_Y_TOTAL) {
    if (tiene(parte, total) && Math.abs(d[parte]) > d[total]) {
      return error(`Datos incompatibles: ${parte} no puede ser mayor que ${total}.`, parte, total);
    }
  }

  // X, Q, sen φ y tan φ cambian de signo a la vez: todos inductivos, capacitivos o cero.
  const firmados = variables.filter(llevaSigno);
  const distinto = firmados.find(v => Math.sign(d[v]) !== Math.sign(d[firmados[0]]));
  if (distinto) {
    return error(`Datos incompatibles: ${firmados[0]} y ${distinto} deben tener el mismo signo. Positivo es carga inductiva; negativo, capacitiva.`,
      firmados[0], distinto);
  }

  // P, S y Q salen de V, I y Z: si una de ellas es 0, no hay potencia. Con R = 0 no hay potencia activa.
  const nula = ['V', 'I', 'Z', 'R'].find(v => tiene(v) && d[v] === 0);
  const potencia = nula && (nula === 'R' ? ['P'] : ['P', 'S', 'Q']).find(v => tiene(v) && d[v] !== 0);
  if (nula && potencia) {
    return error(`Datos incompatibles: con ${nula} = 0, ${potencia} tendría que ser 0.`, nula, potencia);
  }

  if (tiene('cos(φ)')) {
    const cos = d['cos(φ)'];
    // Sin parte resistiva no hay potencia activa, y al revés: R = Z·cos φ y P = S·cos φ.
    const activa = ['R', 'P'].find(v => tiene(v));
    if (activa && cos === 0 && d[activa] > 0) {
      return error(`Datos incompatibles: con cos(φ) = 0 la carga es solo reactiva, así que ${activa} tendría que ser 0.`, 'cos(φ)', activa);
    }
    if (tiene('R') && d['R'] === 0 && cos > 0) {
      return error('Datos incompatibles: con R = 0 la carga es solo reactiva, así que cos(φ) tendría que ser 0.', 'R', 'cos(φ)');
    }
    const otra = ['sen(φ)', 'tan(φ)'].find(v => tiene(v));
    if (otra) {
      const identidad = otra === 'sen(φ)' ? cos ** 2 + d[otra] ** 2 : cos ** 2 * (1 + d[otra] ** 2);
      if (Math.abs(identidad - 1) > MARGEN_ANGULO) {
        return error(`Datos incompatibles: cos(φ) y ${otra} no corresponden al mismo ángulo. Revisa los valores o usa más decimales.`, 'cos(φ)', otra);
      }
    }
  }
  if (tiene('R', 'tan(φ)') && d['R'] === 0) {
    return error('Datos incompatibles: con R = 0 el ángulo es de 90° y tan(φ) no tiene un valor finito.', 'R', 'tan(φ)');
  }
  return null;
}

/** Calcula y revisa el resultado. Una magnitud sin signo no puede dar negativa. */
export function calcularValidado(ecuacion: Equation, datos: Datos, nombrar: Nombrar): { valor: number } | ErrorDatos {
  const objetivo = ecuacion.formula.split(' = ')[0];
  const revisar = `Revisa ${ecuacion.variables.join(', ')}.`;
  const { variables } = ecuacion;
  const valor = ecuacion.compute(datos);

  if (!Number.isFinite(valor)) {
    // El dato en cero que impide el cálculo es el que, al cambiarlo, lo vuelve posible.
    const ceros = variables.filter(v => datos[v] === 0);
    const divisores = ceros.filter(v => Number.isFinite(ecuacion.compute({ ...datos, [v]: 1 })));
    const culpables = divisores.length ? divisores : ceros;
    return culpables.length
      ? { mensaje: `${culpables.map(nombrar).join(' y ')} ${culpables.length > 1 ? 'no pueden' : 'no puede'} ser 0 en esta ecuación: habría una división por cero.`, variables: culpables }
      : { mensaje: 'El resultado supera el rango numérico disponible. Revisa las unidades y magnitudes.', variables: [...variables] };
  }

  const limite = objetivo === 'cos(φ)' || objetivo === 'sen(φ)' ? 1 : Infinity;
  if (Math.abs(valor) > limite + MARGEN_REDONDEO) {
    return { mensaje: `Datos incompatibles: ${objetivo} daría ${formatearDato(Number(valor.toPrecision(3)))} y no puede pasar de 1. ${revisar}`,
      variables: [...variables], incompatible: true };
  }
  if (valor < 0 && !llevaSigno(objetivo)) {
    return { mensaje: `Datos incompatibles: ${objetivo} daría un valor negativo. ${revisar}`, variables: [...variables], incompatible: true };
  }
  return { valor: Math.max(-limite, Math.min(limite, valor)) };
}
