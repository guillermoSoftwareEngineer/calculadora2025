// Analiza el texto de las fórmulas del catálogo, p. ej. 'I = W / (V * sqrt(3))'.
export type Expresion =
  | { tipo: 'numero'; valor: number }
  | { tipo: 'variable'; nombre: string }
  | { tipo: 'raiz' | 'cuadrado' | 'grupo'; dentro: Expresion }
  | { tipo: '+' | '-' | '*' | '/'; izq: Expresion; der: Expresion };

const SIMBOLO = /\s*(tan²\(φ\)|(?:cos|sen|tan)\(φ\)|sqrt|[A-Za-z]+|[πω²()+\-*/]|\d+(?:\.\d+)?)/y;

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
    let nodo = producto();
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
    if (simbolo === 'tan²(φ)') return { tipo: 'cuadrado', dentro: { tipo: 'variable', nombre: 'tan(φ)' } };
    if (/^\d/.test(simbolo ?? '')) return { tipo: 'numero', valor: Number(simbolo) };
    if (!simbolo || /^[)+\-*/²]$/.test(simbolo)) throw new Error(`Expresión incompleta en «${formula}».`);
    return { tipo: 'variable', nombre: simbolo };
  };

  const expresion = suma();
  if (i !== simbolos.length) throw new Error(`Sobran símbolos en «${formula}».`);
  return { objetivo: formula.slice(0, corte), expresion };
}
