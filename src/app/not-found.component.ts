import { Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
@Component({ standalone: true, imports: [RouterLink],
  template: `<main style="max-width:800px;margin:5rem auto;padding:2rem"><h1>Página no encontrada</h1><p>La dirección no corresponde a una herramienta de la calculadora.</p><a routerLink="/">Volver a la calculadora</a></main>`
})
export class NotFoundComponent {
  constructor() {
    inject(Title).setTitle('Página no encontrada · Calculadora de Sistemas Eléctricos');
    inject(Meta).updateTag({ name: 'robots', content: 'noindex, follow' });
  }
}
