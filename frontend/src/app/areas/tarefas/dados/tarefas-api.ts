import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PedidoDeEdicao, PedidoDeTarefa, Tarefa, TarefasDoDia, TipoDeTarefa } from './tarefa';

const URL = '/api/tarefas';

/** As chamadas de Tarefas. O cabeçalho CSRF é posto pelo `HttpClient`. */
@Injectable({ providedIn: 'root' })
export class TarefasApi {
  private readonly http = inject(HttpClient);

  doDia(): Observable<TarefasDoDia> {
    return this.http.get<TarefasDoDia>(URL);
  }

  /** Sem chave de repetição: repetir grava outra tarefa. */
  criar(pedido: PedidoDeTarefa): Observable<Tarefa> {
    return this.http.post<Tarefa>(URL, pedido);
  }

  editar(id: number, pedido: PedidoDeEdicao): Observable<Tarefa> {
    return this.http.put<Tarefa>(`${URL}/${id}`, pedido);
  }

  remover(id: number): Observable<unknown> {
    return this.http.delete(`${URL}/${id}`);
  }

  /** Idempotente nos dois sentidos. */
  concluir(id: number, dia: string, concluida: boolean): Observable<Tarefa> {
    const url = `${URL}/${id}/conclusoes/${dia}`;
    return concluida ? this.http.put<Tarefa>(url, null) : this.http.delete<Tarefa>(url);
  }

  /** `ids` é a seção inteira de hoje, na ordem nova. */
  reordenar(tipo: TipoDeTarefa, ids: number[]): Observable<TarefasDoDia> {
    return this.http.put<TarefasDoDia>(`${URL}/ordem`, { tipo, ids });
  }
}
