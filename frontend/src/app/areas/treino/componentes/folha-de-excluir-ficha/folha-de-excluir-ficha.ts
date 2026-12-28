import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, output, signal } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { TreinoApi } from '../../dados/treino-api';

/** A confirmação antes de apagar uma ficha. */
@Component({
  selector: 'app-folha-de-excluir-ficha',
  imports: [Alerta, Botao, FolhaInferior],
  templateUrl: './folha-de-excluir-ficha.html',
  styleUrl: './folha-de-excluir-ficha.css',
})
export class FolhaDeExcluirFicha {
  readonly fichaId = input.required<number>();
  readonly efeito = input.required<string>();
  readonly excluida = output<void>();
  readonly voltar = output<void>();

  private readonly api = inject(TreinoApi);
  protected readonly enviando = signal(false);
  protected readonly aviso = signal<Aviso | null>(null);

  /** Com o pedido em curso a folha fica: fechada, a resposta se perderia. */
  protected sair(): void {
    if (!this.enviando()) {
      this.voltar.emit();
    }
  }

  protected excluir(): void {
    if (this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.aviso.set(null);
    this.api.excluir(this.fichaId()).subscribe({
      next: () => this.excluida.emit(),
      error: (erro: HttpErrorResponse) => {
        // Já não existe: o resultado pedido está feito.
        if (erro.status === 404) {
          this.excluida.emit();
          return;
        }
        this.enviando.set(false);
        this.aviso.set({
          titulo: 'Não foi possível excluir a ficha',
          texto: 'Verifique a conexão e tente de novo.',
        });
      },
    });
  }
}
