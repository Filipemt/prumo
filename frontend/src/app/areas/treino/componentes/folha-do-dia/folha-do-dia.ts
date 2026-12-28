import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { OpcaoDeFicha } from '@componentes/opcao-de-ficha/opcao-de-ficha';
import { falhaDeGravacao } from '@nucleo/envio/falha-de-gravacao';
import { DiaDaSemana, Ficha, Semana } from '../../dados/ficha';
import { diasDaFicha, emLista, nomeDoDia, quantidadeDeExercicios } from '../../dados/textos';
import { TreinoApi } from '../../dados/treino-api';

/** A folha de um dia: escolher a ficha ou descanso grava no toque. */
@Component({
  selector: 'app-folha-do-dia',
  imports: [Alerta, FolhaInferior, OpcaoDeFicha],
  templateUrl: './folha-do-dia.html',
  styleUrl: './folha-do-dia.css',
})
export class FolhaDoDia {
  readonly dia = input.required<DiaDaSemana>();
  readonly fichas = input.required<Ficha[]>();
  readonly semana = input.required<Semana>();
  readonly gravado = output<Semana>();
  readonly fechar = output<void>();
  /** A ficha escolhida não existe mais: a tela precisa ser relida. */
  readonly desatualizada = output<void>();

  private readonly api = inject(TreinoApi);
  protected readonly enviando = signal(false);
  protected readonly aviso = signal<Aviso | null>(null);

  protected readonly titulo = computed(() => nomeDoDia(this.dia().dia));
  protected readonly atual = computed(() => this.dia().ficha?.id ?? null);
  protected readonly opcoes = computed(() =>
    this.fichas().map((ficha) => {
      const dias = diasDaFicha(this.semana(), ficha.id);
      const quantidade = quantidadeDeExercicios(ficha.exercicios.length);
      return {
        id: ficha.id,
        nome: ficha.nome,
        texto: [ficha.descricao, quantidade].filter(Boolean).join(' · '),
        dias: dias.length ? emLista(dias) : '',
      };
    }),
  );

  /** Com o pedido em curso a folha fica: fechada, a resposta se perderia. */
  protected sair(): void {
    if (!this.enviando()) {
      this.fechar.emit();
    }
  }

  protected escolher(fichaId: number | null): void {
    if (this.enviando()) {
      return;
    }
    if (fichaId === this.atual()) {
      this.fechar.emit();
      return;
    }
    this.enviando.set(true);
    this.aviso.set(null);
    // Sem cancelar ao fechar: o pedido pode já ter sido gravado.
    this.api.definirDia(this.dia().dia, fichaId).subscribe({
      next: (semana) => this.gravado.emit(semana),
      error: (erro: HttpErrorResponse) => {
        this.enviando.set(false);
        const generico = {
          titulo: 'Não foi possível salvar o dia',
          texto: 'Verifique a conexão e tente de novo.',
        };
        this.aviso.set(falhaDeGravacao(erro, generico, []).aviso);
        if (erro.status === 404) {
          this.desatualizada.emit();
        }
      },
    });
  }
}
