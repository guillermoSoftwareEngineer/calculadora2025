import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';  // Ahora sí encontrará el módulo

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes)
  ]
};
