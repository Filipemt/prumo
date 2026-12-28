import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Hoje } from '../sessao-de-treino';
import { TreinoDoDia } from '../treino-do-dia';
import type { Ficha, Semana } from '../ficha';
import { URL_DE_HOJE, hoje } from './sessao';
import { FICHAS, SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA } from './treino';

/** O estado do treino do dia com o backend HTTP simulado. */
export function montarTreino() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), TreinoDoDia],
  });
  const http = TestBed.inject(HttpTestingController);
  const estado = TestBed.inject(TreinoDoDia);
  const um = (metodo: string, url: string) => http.expectOne({ method: metodo, url });
  const responder = (metodo: string, url: string, corpo: unknown) =>
    um(metodo, url).flush(structuredClone(corpo) as object);
  const falhar = (metodo: string, url: string, status = 500, corpo: object | null = null) =>
    um(metodo, url).flush(corpo, { status, statusText: 'Falha' });
  /** Responde a releitura que já foi pedida. */
  function reler(resposta: Hoje = hoje(), fichas: Ficha[] = FICHAS, semana: Semana = SEMANA) {
    responder('GET', URL_DE_HOJE, resposta);
    responder('GET', URL_DAS_FICHAS, { fichas });
    responder('GET', URL_DA_SEMANA, semana);
  }
  function abrir(resposta?: Hoje, fichas?: Ficha[]) {
    estado.carregar();
    reler(resposta, fichas);
  }
  return { http, estado, um, responder, falhar, abrir, reler };
}
