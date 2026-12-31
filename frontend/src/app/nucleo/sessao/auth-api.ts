import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AreasLigadas, EscolhaDeAreas, Usuario } from './usuario';

/** Início do login: é navegação de página inteira (um link), nunca uma chamada do HttpClient. */
export const URL_DO_LOGIN = '/api/auth/login/google';

/** Endpoints de sessão do contrato da PRUMO-8. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);

  usuarioAtual(): Observable<Usuario> {
    return this.http.get<Usuario>('/api/auth/me');
  }

  /** Grava as quatro áreas de uma vez; o dono vem da sessão. */
  escolherAreas(areas: AreasLigadas): Observable<EscolhaDeAreas> {
    return this.http.put<EscolhaDeAreas>('/api/conta/areas', areas);
  }

  sair(): Observable<void> {
    return this.http.post<void>('/api/auth/logout', null);
  }
}
