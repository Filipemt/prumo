import { Component, computed, input } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Painel } from '@componentes/painel/painel';
import { resumoDaCarga } from '../../dados/carga';
import type { ExercicioNaTela } from '../../dados/exercicios-na-tela';

/** O painel "Cargas de hoje": cada carga do treino concluído, comparada à última vez. */
@Component({
  selector: 'app-cargas-de-hoje',
  imports: [CabecalhoDoPainel, LinhaDeDetalhe, Painel],
  templateUrl: './cargas-de-hoje.html',
  styleUrl: './cargas-de-hoje.css',
})
export class CargasDeHoje {
  readonly exercicios = input.required<ExercicioNaTela[]>();

  protected readonly linhas = computed(() =>
    this.exercicios().map((e) => ({ posicao: e.posicao, nome: e.nome, ...resumoDaCarga(e) })),
  );
}
