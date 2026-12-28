import { Component, computed, input, output } from '@angular/core';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { LinhaDeExercicio } from '@componentes/linha-de-exercicio/linha-de-exercicio';
import { Painel } from '@componentes/painel/painel';
import { textoDaCarga } from '../../dados/carga';
import type { ExercicioNaTela } from '../../dados/exercicios-na-tela';
import type { FichaDeHoje } from '../../dados/sessao-de-treino';
import { quantidadeDeExercicios } from '../../dados/textos';

/**
 * O painel "Exercícios": a prévia da ficha, antes de iniciar, ou os do treino, para marcar e
 * registrar a carga.
 */
@Component({
  selector: 'app-exercicios-do-treino',
  imports: [Alerta, Botao, CabecalhoDoPainel, LinhaDeExercicio, Painel],
  templateUrl: './exercicios-do-treino.html',
  styleUrl: './exercicios-do-treino.css',
})
export class ExerciciosDoTreino {
  /** A ficha antes de iniciar; sem ela, valem os do treino. */
  readonly ficha = input<FichaDeHoje | null>(null);
  readonly exercicios = input<ExercicioNaTela[]>([]);
  readonly desativado = input(false);
  readonly marcar = output<{ posicao: number; feito: boolean }>();
  readonly digitar = output<{ posicao: number; carga: string }>();
  readonly confirmar = output<number>();
  readonly tentarDeNovo = output<void>();

  protected readonly linhas = computed(() => {
    const ficha = this.ficha();
    const origem = ficha
      ? ficha.exercicios.map((e, i) => ({
          ...e,
          posicao: i + 1,
          feito: false,
          carga: '',
          erro: undefined,
        }))
      : this.exercicios();
    return origem.map((e) => ({
      ...e,
      detalhe: `${e.series} × ${e.repeticoes} · descanso ${e.descansoSegundos} s`,
      ultima: e.ultimaCarga === null ? null : textoDaCarga(e.ultimaCarga),
    }));
  });
  protected readonly meta = computed(() => {
    const total = this.linhas().length;
    const feitos = this.linhas().filter((e) => e.feito).length;
    return this.ficha() ? quantidadeDeExercicios(total) : `${feitos} de ${total} feitos`;
  });
  protected readonly falhou = computed(
    () => !this.ficha() && this.exercicios().some((e) => e.situacao === 'falhou'),
  );
}
