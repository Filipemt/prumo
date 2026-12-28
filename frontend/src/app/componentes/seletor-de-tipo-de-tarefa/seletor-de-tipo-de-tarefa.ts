import { Component, model } from '@angular/core';
import type { TipoDeTarefa } from '@areas/tarefas/dados/tarefa';

let seletores = 0;

/** Componente "Seletor de tipo de tarefa" do design. Variante é o "Ativo". */
@Component({
  selector: 'app-seletor-de-tipo-de-tarefa',
  templateUrl: './seletor-de-tipo-de-tarefa.html',
  styleUrl: './seletor-de-tipo-de-tarefa.css',
})
export class SeletorDeTipoDeTarefa {
  readonly valor = model.required<TipoDeTarefa>();

  protected readonly nome = `tipo-de-tarefa-${++seletores}`;
  protected readonly tipos: { valor: TipoDeTarefa; rotulo: string }[] = [
    { valor: 'DIARIA', rotulo: 'Diária' },
    { valor: 'AVULSA', rotulo: 'Avulsa' },
  ];
}
