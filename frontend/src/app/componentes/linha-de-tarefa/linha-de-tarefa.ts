import { Component, input, output } from '@angular/core';
import { Checkbox } from '../checkbox/checkbox';
import { Etiqueta, TipoDeEtiqueta } from '../etiqueta/etiqueta';

export interface EtiquetaDaTarefa {
  tipo: TipoDeEtiqueta;
  rotulo: string;
}

/**
 * Componente "Linha de tarefa" do design. O "Estado" é `concluida`. Tocar no círculo ou no título
 * marca; quem guarda o estado é quem usa a linha. Com `somenteLeitura`, é a linha do histórico: o
 * círculo não muda e o título não vem riscado.
 */
@Component({
  selector: 'li[appLinhaDeTarefa]',
  imports: [Checkbox, Etiqueta],
  host: {
    '[class.feita]': 'concluida() && !somenteLeitura()',
    '[class.somente-leitura]': 'somenteLeitura()',
  },
  templateUrl: './linha-de-tarefa.html',
  styleUrl: './linha-de-tarefa.css',
})
export class LinhaDeTarefa {
  readonly titulo = input.required<string>();
  readonly concluida = input.required<boolean>();
  readonly etiqueta = input<EtiquetaDaTarefa | null>(null);
  readonly somenteLeitura = input(false);
  readonly alternar = output<void>();

  protected marcar(evento: Event): void {
    // O navegador não muda o círculo por conta própria: ele mostra o que `concluida` disser.
    evento.preventDefault();
    this.alternar.emit();
  }
}
