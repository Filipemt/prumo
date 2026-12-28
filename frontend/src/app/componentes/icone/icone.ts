import { Component, input } from '@angular/core';

export type NomeDoIcone =
  | 'hoje'
  | 'financas'
  | 'treino'
  | 'tarefas'
  | 'agenda'
  | 'adicionar'
  | 'seta'
  | 'conta'
  | 'erro'
  | 'tentar-de-novo'
  | 'chevron-esquerda'
  | 'chevron-direita'
  | 'chevron-baixo'
  | 'carteira'
  | 'investimento'
  | 'gasto'
  | 'categorias'
  | 'lista'
  | 'recibo'
  | 'lapis'
  | 'fechar';

/**
 * Traçados do Penpot (caixa de 16 px, traço 1,5). `conta` e `erro` seguem o mesmo estilo: o
 * primeiro não foi desenhado, o segundo vem do componente "Estado de erro".
 */
@Component({
  selector: 'app-icone',
  host: { 'aria-hidden': 'true' },
  templateUrl: './icone.html',
  styleUrl: './icone.css',
})
export class Icone {
  readonly nome = input.required<NomeDoIcone>();
}
