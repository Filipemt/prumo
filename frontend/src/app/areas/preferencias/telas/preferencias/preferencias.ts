import { Component, inject, signal } from '@angular/core';
import { AREAS_OPCIONAIS, DESCRICAO_DAS_AREAS } from '@estrutura/areas';
import { Alerta } from '@componentes/alerta/alerta';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { Painel } from '@componentes/painel/painel';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { ChaveDeArea } from '@nucleo/sessao/usuario';
import { LinhaDeArea } from '../../componentes/linha-de-area/linha-de-area';

/** Liga e desliga as áreas, com efeito imediato. Se não salvar, o interruptor volta. */
@Component({
  selector: 'app-preferencias',
  imports: [Alerta, CabecalhoDeTela, LinhaDeArea, Painel],
  templateUrl: './preferencias.html',
  styleUrl: './preferencias.css',
})
export class Preferencias {
  protected readonly conta = inject(AreasDaConta);

  protected readonly opcoes = AREAS_OPCIONAIS.map((area) => ({
    ...area,
    descricao: DESCRICAO_DAS_AREAS[area.chave],
  }));
  protected readonly salvando = signal(false);
  protected readonly falhou = signal(false);

  protected alternar(chave: ChaveDeArea, ligada: boolean): void {
    this.salvando.set(true);
    this.falhou.set(false);
    this.conta.salvar({ ...this.conta.ligadas(), [chave]: ligada }).subscribe({
      next: () => this.salvando.set(false),
      error: () => {
        this.salvando.set(false);
        this.falhou.set(true);
      },
    });
  }
}
