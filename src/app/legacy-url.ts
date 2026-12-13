// Convierte el formato histórico del router, sin tocar anclas como #contact.
export function migrateLegacyUrl(address: string, baseHref: string): string | null {
  const url = new URL(address);
  if (!url.hash.startsWith('#/')) return null;
  const legacy = url.hash.slice(2);
  const separator = legacy.indexOf('?');
  const route = (separator < 0 ? legacy : legacy.slice(0, separator)).replace(/\/$/, '');
  const query = separator < 0 ? '' : legacy.slice(separator + 1);
  if (!['', 'monofasico', 'potencia-trifasica', 'factor-de-potencia', 'impedancia', 'analisis-ac'].includes(route)) return null;
  const base = new URL(baseHref, url.origin);
  url.pathname = base.pathname.replace(/\/?$/, '/') + (route ? route + '/' : '');
  if (query) url.search = query;
  url.hash = '';
  return url.pathname + url.search;
}
