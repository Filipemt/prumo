import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { enviarFuso } from '@nucleo/envio/interceptor-fuso';
import { encerrarAoReceber401 } from '@nucleo/sessao/interceptor-401';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([enviarFuso, encerrarAoReceber401])),
    provideRouter(routes, withComponentInputBinding()),
    // Só em produção: no desenvolvimento, o cache esconderia as mudanças.
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode() }),
  ],
};
