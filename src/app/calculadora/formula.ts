// Analiza el texto de las fórmulas del catálogo, p. ej. 'I = P / (V * sqrt(3))'.
export type Expresion =
  | { tipo: 'numero'; valor: number }
  | { tipo: 'variable'; nombre: string }
  | { tipo: 'raiz' | 'cuadrado' | 'grupo'; dentro: Expresion }
  | { tipo: 'signo'; signo: '-' | '±'; dentro: Expresion }
  | { tipo: '+' | '-' | '*' | '/'; izq: Expresion; der: Expresion };

const SIMBOLO = /\s*((?:cos|sen|tan)²?\(φ\)|sqrt|[A-Za-z]+|[πω²()+\-±*/]|\d+(?:\.\d+)?)/y;

function separar(texto: string): string[] {
  const simbolos: string[] = [];
  let posicion = 0;
  while (posicion < texto.length) {
    SIMBOLO.lastIndex = posicion;
    const hallado = SIMBOLO.exec(texto);
    if (!hallado) throw new Error(`Símbolo no reconocido en «${texto}», posición ${posicion}.`);
    simbolos.push(hallado[1]);
    posicion = SIMBOLO.lastIndex;
  }
  return simbolos;
}

export function analizarFormula(formula: string): { objetivo: string; expresion: Expresion } {
  const corte = formula.indexOf(' = ');
  if (corte < 0) throw new Error(`La fórmula «${formula}» no tiene signo igual.`);
  const simbolos = separar(formula.slice(corte + 3));
  let i = 0;
  const exigir = (simbolo: string) => {
    if (simbolos[i++] !== simbolo) throw new Error(`Se esperaba «${simbolo}» en «${formula}».`);
  };

  const suma = (): Expresion => {
    // Signo inicial, como en Q = -sqrt(S² - P²) o ±sqrt(S² - P²).
    let nodo: Expresion = simbolos[i] === '-' || simbolos[i] === '±'
      ? { tipo: 'signo', signo: simbolos[i++] as '-' | '±', dentro: producto() } : producto();
    while (simbolos[i] === '+' || simbolos[i] === '-') {
      nodo = { tipo: simbolos[i++] as '+' | '-', izq: nodo, der: producto() };
    }
    return nodo;
  };
  const producto = (): Expresion => {
    let nodo = potencia();
    while (simbolos[i] === '*' || simbolos[i] === '/') {
      nodo = { tipo: simbolos[i++] as '*' | '/', izq: nodo, der: potencia() };
    }
    return nodo;
  };
  const potencia = (): Expresion => {
    const nodo = primario();
    if (simbolos[i] !== '²') return nodo;
    i++;
    return { tipo: 'cuadrado', dentro: nodo };
  };
  const primario = (): Expresion => {
    const simbolo = simbolos[i++];
    if (simbolo === 'sqrt' || simbolo === '(') {
      if (simbolo === 'sqrt') exigir('(');
      const dentro = suma();
      exigir(')');
      return { tipo: simbolo === 'sqrt' ? 'raiz' : 'grupo', dentro };
    }
    if (/²\(φ\)$/.test(simbolo ?? '')) return { tipo: 'cuadrado', dentro: { tipo: 'variable', nombre: simbolo.replace('²', '') } };
    if (/^\d/.test(simbolo ?? '')) return { tipo: 'numero', valor: Number(simbolo) };
    if (!simbolo || /^[)+\-±*/²]$/.test(simbolo)) throw new Error(`Expresión incompleta en «${formula}».`);
    return { tipo: 'variable', nombre: simbolo };
  };

  const expresion = suma();
  if (i !== simbolos.length) throw new Error(`Sobran símbolos en «${formula}».`);
  return { objetivo: formula.slice(0, corte), expresion };
}

const VARIABLES: Record<string, string> = {
  XL: 'X_L', XC: 'X_C', 'ω': '\\omega', 'π': '\\pi',
  'cos(φ)': '\\cos\\varphi', 'sen(φ)': '\\operatorname{sen}\\varphi', 'tan(φ)': '\\tan\\varphi'
};
const variable = (nombre: string) => VARIABLES[nombre] ?? nombre;

/** En compacta, los productos van sin punto: 2πfL en lugar de 2·π·f·L. */
function latex(e: Expresion, compacta: boolean): string {
  // La raya de la fracción y la raíz ya agrupan: sus paréntesis sobran.
  const ver = (x: Expresion) => latex(x, compacta);
  const sinGrupo = (x: Expresion) => ver(x.tipo === 'grupo' ? x.dentro : x);
  switch (e.tipo) {
    case 'numero': return String(e.valor);
    case 'variable': return variable(e.nombre);
    case 'raiz': return `\\sqrt{${ver(e.dentro)}}`;
    case 'signo': return `${e.signo === '±' ? '\\pm' : '-'}${ver(e.dentro)}`;
    case 'grupo': return `\\left(${ver(e.dentro)}\\right)`;
    case 'cuadrado':
      // tan²φ, no tan φ², que se leería como el cuadrado del ángulo.
      return e.dentro.tipo === 'variable' && e.dentro.nombre.endsWith('(φ)') ? ver(e.dentro).replace('\\varphi', '^2\\varphi') : `${ver(e.dentro)}^2`;
    case '/': return `\\frac{${sinGrupo(e.izq)}}{${sinGrupo(e.der)}}`;
    case '*': return `${ver(e.izq)} ${compacta ? '' : '\\cdot '}${ver(e.der)}`;
    default: return `${ver(e.izq)} ${e.tipo} ${ver(e.der)}`;
  }
}

/** Convierte el texto del catálogo en LaTeX sin cambiar su estructura. */
export function formulaALatex(formula: string): string {
  const { objetivo, expresion } = analizarFormula(formula);
  const compacta = /[πω]/.test(formula);
  // Si no cabe en una línea, el corte va antes del + o del −, nunca después.
  const suma = expresion.tipo === '+' || expresion.tipo === '-'
    ? `${latex(expresion.izq, compacta)} \\allowbreak ${expresion.tipo} \\nobreak ${latex(expresion.der, compacta)}` : latex(expresion, compacta);
  return `${variable(objetivo)} = ${suma}`;
}
