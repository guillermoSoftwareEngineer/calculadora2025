export async function copiarTexto(texto: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Portapapeles no disponible');
  await navigator.clipboard.writeText(texto);
}

export function desplazarHacia(id: string, enfocar = false): void {
  if (typeof window === 'undefined') return;
  setTimeout(() => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
    // El botón pulsado desaparece al cambiar de paso; el foco sigue al paso nuevo.
    if (enfocar) el.focus({ preventScroll: true });
  }, 60);
}
