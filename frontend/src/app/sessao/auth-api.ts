import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Usuario } from './usuario';

/** Início do login: é navegação de página inteira (um link), nunca uma chamada do HttpClient. */
export const URL_DO_LOGIN = '/api/auth/login/google';

/** Endpoints de sessão do contrato da PRUMO-8. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);

  usuarioAtual(): Observable<Usuario> {
    return this.http.get<Usuario>('/api/auth/me');
  }

  sair(): Observable<void> {
    return this.http.post<void>('/api/auth/logout', null);
  }
}
