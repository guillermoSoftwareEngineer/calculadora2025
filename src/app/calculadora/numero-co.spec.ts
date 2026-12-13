import { formatearDato, formatearNumero, leerNumero } from './numero-co';

describe('Formato numérico colombiano', () => {
  it('escribe miles con punto y decimales con coma', () => {
    const casos: [number, number, string][] = [
      [3810.5117765, 2, '3.810,51'], [1153910.4, 0, '1.153.910'], [999, 2, '999,00'], [-1800, 2, '-1.800,00'],
      [0, 2, '0,00'], [0.9, 2, '0,90'], [1e-7, 2, '1,00e-7'], [0.00381051, 2, '0,00381'], [-0.0018, 2, '-0,0018'], [0.00000123456, 2, '0,00000123'], [2.5e9, 1, '2,5e+9'], [Infinity, 2, '--']
    ];
    for (const [valor, decimales, texto] of casos) expect(formatearNumero(valor, decimales)).toBe(texto);
  });

  it('lee los formatos que escribe el usuario', () => {
    const casos: [string, number | null][] = [
      ['3.810,51', 3810.51], ['3810,51', 3810.51], ['13.200', 13200], ['1.153.910,4', 1153910.4], ['0,9', 0.9],
      ['0.9', 0.9], ['0.125', 0.125], ['12.7', 12.7], ['-6', -6], ['−6,5', -6.5], ['1,5e-6', 1.5e-6], [' 220 ', 220], ['', null]
    ];
    for (const [texto, valor] of casos) expect(leerNumero(texto)).withContext(texto).toBe(valor);
  });

  it('rechaza textos ambiguos o que no son números', () => {
    for (const texto of ['3,810.51', '1.23.456', '12a', '1,2,3', '-', '0x10', 'Infinity']) {
      expect(leerNumero(texto)).withContext(texto).toBeNaN();
    }
  });

  it('un dato escrito por la aplicación se vuelve a leer igual', () => {
    for (const valor of [220, 13200, 0.05, 1234567.891, 4.7e-5, 1e-8, -6.25, 1e21]) {
      expect(leerNumero(formatearDato(valor))).toBe(valor);
    }
  });
});
