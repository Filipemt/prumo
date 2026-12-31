import { Component, Injector, afterNextRender, inject, output, signal } from '@angular/core';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { OpcaoDeAdicionar } from '@componentes/opcao-de-adicionar/opcao-de-adicionar';
import { FormularioDoEvento } from '@areas/agenda/componentes/formulario-do-evento/formulario-do-evento';
import { AgendaDoPeriodo } from '@areas/agenda/dados/agenda-do-periodo';
import type { Desfecho } from '@areas/agenda/dados/evento-aberto';
import { momento } from '@areas/agenda/dados/momento';
import { EnviosFalhos } from '@areas/financas/componentes/envios-falhos/envios-falhos';
import { FormularioDoLancamento } from '@areas/financas/componentes/formulario-do-lancamento/formulario-do-lancamento';
import { RELOGIO } from '@nucleo/formato/relogio';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { FormularioDaTarefa } from '../formulario-da-tarefa/formulario-da-tarefa';

interface Aberta {
  folha: 'escolha' | 'gasto' | 'tarefa' | 'evento';
  /** O botão que abriu, para onde o foco volta. */
  origem: HTMLElement;
}

/** O "Adicionar" de Hoje: a escolha do que registrar e a folha de cada escolha, sem sair da tela. */
@Component({
  selector: 'app-adicionar-de-hoje',
  imports: [
    EnviosFalhos,
    FolhaInferior,
    FormularioDaTarefa,
    FormularioDoEvento,
    FormularioDoLancamento,
    OpcaoDeAdicionar,
  ],
  templateUrl: './adicionar-de-hoje.html',
  styleUrl: './adicionar-de-hoje.css',
})
export class AdicionarDeHoje {
  /** Quem abriu já não está na tela: quem usa leva o foco a outro lugar. */
  readonly semOrigem = output();

  private readonly injetor = inject(Injector);
  private readonly relogio = inject(RELOGIO);
  protected readonly agenda = inject(AgendaDoPeriodo);
  protected readonly ligadas = inject(AreasDaConta).ligadas;
  /** O dia e a hora sugeridos ao evento, lidos quando ele é escolhido. */
  protected quando = momento(this.relogio());
  protected readonly aberta = signal<Aberta | null>(null);
  /** O que acabou de ser gravado, à espera de a folha sair para ser anunciado. */
  protected gravacao = '';
  protected readonly anuncio = signal('');

  abrir(origem: HTMLElement): void {
    this.gravacao = '';
    this.anuncio.set('');
    this.aberta.set({ folha: 'escolha', origem });
  }

  protected escolher(folha: Aberta['folha']): void {
    this.quando = momento(this.relogio());
    this.aberta.update((aberta) => aberta && { ...aberta, folha });
  }

  protected fecharEvento({ mensagem, recarregar }: Desfecho): void {
    this.gravacao = mensagem;
    if (recarregar) {
      this.agenda.recarregar();
    }
    this.fechar();
  }

  protected fechar(): void {
    const origem = this.aberta()?.origem;
    if (!origem) {
      return;
    }
    this.aberta.set(null);
    // Só depois de a folha sair: enquanto ela está aberta, o resto da página não aceita foco.
    afterNextRender(
      () => {
        this.anuncio.set(this.gravacao);
        if (origem.isConnected) {
          origem.focus();
        } else {
          this.semOrigem.emit();
        }
      },
      { injector: this.injetor },
    );
  }
}
