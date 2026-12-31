import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AcaoDeAdicionar } from '../acao-de-adicionar';
import { AREAS, Area, areasVisiveis } from '../areas';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { AbaDaBarra } from '@componentes/aba-da-barra/aba-da-barra';
import { BotaoAdicionar } from '@componentes/botao-adicionar/botao-adicionar';

/** Navegação do celular. Tarefas fica fora: é acessada por Hoje (decisão do dono). */
@Component({
  selector: 'app-barra-inferior',
  imports: [RouterLink, RouterLinkActive, AbaDaBarra, BotaoAdicionar],
  templateUrl: './barra-inferior.html',
  styleUrl: './barra-inferior.css',
})
export class BarraInferior {
  protected readonly adicionar = inject(AcaoDeAdicionar).acao;

  private readonly conta = inject(AreasDaConta);

  /** Os dois grupos ficam um de cada lado do botão Adicionar; área desligada sai do grupo. */
  protected readonly grupos = computed<Area[][]>(() => {
    const visiveis = new Set(areasVisiveis(this.conta.ligadas()).map(({ caminho }) => caminho));
    return [
      [AREAS.hoje, AREAS.financas],
      [AREAS.treino, AREAS.agenda],
    ].map((grupo) => grupo.filter(({ caminho }) => visiveis.has(caminho)));
  });
}
