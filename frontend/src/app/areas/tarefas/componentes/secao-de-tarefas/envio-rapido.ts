import { HttpErrorResponse } from '@angular/common/http';
import { inject, signal } from '@angular/core';
import { Aviso } from '@componentes/alerta/alerta';
import { falhaDeGravacao } from '@nucleo/envio/falha-de-gravacao';
import { ListaDeTarefas } from '../../dados/lista-de-tarefas';
import { TipoDeTarefa } from '../../dados/tarefa';
import { CampoDaTarefa, ErrosDaTarefa, validar } from '../../dados/validacao';

const FALHA: Aviso = {
  titulo: 'Não foi possível salvar a tarefa',
  texto: 'O texto continua no campo. Pressione Enter para tentar de novo.',
};
const CAMPOS: readonly CampoDaTarefa[] = ['titulo', 'prazo'];

/**
 * O que o campo rápido de uma seção tem digitado e o envio dele. O texto só é apagado depois que a
 * API grava. Só na construção do componente dono do campo.
 */
export class EnvioRapido {
  private readonly lista = inject(ListaDeTarefas);

  readonly titulo = signal('');
  readonly prazo = signal('');
  readonly erros = signal<ErrosDaTarefa>({});
  readonly aviso = signal<Aviso | null>(null);
  readonly enviando = signal(false);

  constructor(
    private readonly tipo: () => TipoDeTarefa,
    private readonly gravada: () => void,
  ) {}

  enviar(): void {
    const erros = validar(this.titulo(), this.prazo(), this.lista.dia());
    this.erros.set(erros);
    this.aviso.set(null);
    if (this.enviando() || Object.keys(erros).length) {
      return;
    }
    this.enviando.set(true);
    const pedido = {
      tipo: this.tipo(),
      titulo: this.titulo().trim(),
      prazo: this.prazo() || null,
    };
    this.lista.criar(pedido).subscribe({
      next: () => {
        this.enviando.set(false);
        this.titulo.set('');
        this.prazo.set('');
        this.gravada();
      },
      error: (erro: HttpErrorResponse) => {
        this.enviando.set(false);
        const falha = falhaDeGravacao(erro, FALHA, CAMPOS);
        this.erros.set(falha.erros);
        // O 401 leva a Entrar, que desfaz a tela.
        this.aviso.set(erro.status === 401 ? null : falha.aviso);
      },
    });
  }
}
