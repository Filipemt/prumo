import { Component, computed, input, output } from '@angular/core';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Painel } from '@componentes/painel/painel';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import type { TreinoFeito } from '../../dados/historico';
import { cargaDoExercicio, diaEDuracao } from '../../dados/textos-do-historico';

export interface ExercicioEscolhido {
  id: number;
  nome: string;
  /** A linha tocada, para o foco voltar a ela. */
  origem: HTMLElement;
}

/** O cartão "Treino · …" do histórico: a ficha, o dia, a duração e o que foi feito. */
@Component({
  selector: 'app-painel-do-treino-feito',
  imports: [LinhaDeDetalhe, Painel, VazioCompacto],
  templateUrl: './painel-do-treino-feito.html',
  styleUrl: './painel-do-treino-feito.css',
})
export class PainelDoTreinoFeito {
  readonly treino = input.required<TreinoFeito>();
  readonly hoje = input.required<string>();
  readonly escolher = output<ExercicioEscolhido>();

  protected readonly quando = computed(() => diaEDuracao(this.treino(), this.hoje()));
  protected readonly linhas = computed(() =>
    this.treino().exercicios.map((e) => ({
      posicao: e.posicao,
      id: e.exercicioId,
      nome: e.nome,
      carga: cargaDoExercicio(e),
    })),
  );
}
