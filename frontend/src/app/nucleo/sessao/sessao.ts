import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { AuthApi } from './auth-api';
import { Usuario } from './usuario';

export type EstadoDaSessao = 'desconhecida' | 'carregando' | 'autenticada' | 'anonima' | 'erro';

@Injectable({ providedIn: 'root' })
export class Sessao {
  private readonly api = inject(AuthApi);
  private readonly estadoAtual = signal<EstadoDaSessao>('desconhecida');
  private readonly usuarioAtual = signal<Usuario | null>(null);

  readonly estado = this.estadoAtual.asReadonly();
  readonly usuario = this.usuarioAtual.asReadonly();

  /**
   * Consulta o backend só quando ainda não se sabe a resposta. Quem estava sem sessão só a
   * ganha voltando do Google, o que recarrega a aplicação.
   */
  verificar(): Observable<EstadoDaSessao> {
    const atual = this.estadoAtual();
    if (atual === 'autenticada' || atual === 'anonima') {
      return of(atual);
    }
    this.estadoAtual.set('carregando');
    return this.api.usuarioAtual().pipe(
      tap((usuario) => this.usuarioAtual.set(usuario)),
      map((): EstadoDaSessao => 'autenticada'),
      catchError((erro: HttpErrorResponse) =>
        of<EstadoDaSessao>(erro.status === 401 ? 'anonima' : 'erro'),
      ),
      tap((estado) => this.estadoAtual.set(estado)),
    );
  }

  /**
   * Pergunta de novo, sem bloquear a tela, se a sessão ainda vale. O 401 é tratado pelo
   * interceptor; outras falhas não derrubam quem já está dentro.
   */
  revalidar(): void {
    this.api.usuarioAtual().subscribe({
      next: (usuario) => this.usuarioAtual.set(usuario),
      error: () => undefined,
    });
  }

  sair(): Observable<void> {
    return this.api.sair().pipe(tap(() => this.encerrar()));
  }

  encerrar(): void {
    this.usuarioAtual.set(null);
    this.estadoAtual.set('anonima');
  }
}
