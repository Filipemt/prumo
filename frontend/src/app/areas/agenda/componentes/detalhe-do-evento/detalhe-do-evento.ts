import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Botao } from '@componentes/botao/botao';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Link } from '@componentes/link/link';
import { AgendaApi } from '../../dados/agenda-api';
import { corDoEvento } from '../../dados/cores';
import { textoDaDescricao } from '../../dados/descricao';
import { EnvioDoEvento } from '../../dados/envio-do-evento';
import type { Alcance, Evento } from '../../dados/evento';
import type { Desfecho } from '../../dados/evento-aberto';
import { NOMES_DA_REPETICAO, quandoDoEvento } from '../../dados/quando';
import { EscolhaDoAlcance } from '../escolha-do-alcance/escolha-do-alcance';
import { FalhaDoEvento } from '../falha-do-evento/falha-do-evento';

/** Os dados de um evento e a exclusão dele, com confirmação. */
@Component({
  selector: 'app-detalhe-do-evento',
  imports: [Botao, EscolhaDoAlcance, FalhaDoEvento, FolhaInferior, LinhaDeDetalhe, Link],
  templateUrl: './detalhe-do-evento.html',
  styleUrl: './detalhe-do-evento.css',
})
export class DetalheDoEvento {
  readonly evento = input.required<Evento>();
  /** Leva se uma exclusão ficou sem confirmação: a visão precisa ser consultada de novo. */
  readonly editar = output<boolean>();
  readonly fechado = output<Desfecho>();

  private readonly api = inject(AgendaApi);
  protected readonly envio = new EnvioDoEvento();

  protected readonly confirmando = signal(false);
  protected readonly alcance = signal<Alcance>('SOMENTE_ESTE');

  private readonly nome = computed(() => this.evento().titulo.trim() || '(Sem título)');
  protected readonly quando = computed(() => quandoDoEvento(this.evento()));
  protected readonly cor = computed(() => corDoEvento(this.evento().cor));
  protected readonly repeticao = computed(() => NOMES_DA_REPETICAO[this.evento().repeticao]);
  protected readonly descricao = computed(() => textoDaDescricao(this.evento().descricao));
  /** Só um endereço `https` vira link. */
  protected readonly meet = computed(() => {
    const link = this.evento().linkMeet;
    return link?.startsWith('https://') ? link : null;
  });

  protected readonly titulo = computed(() => {
    if (!this.confirmando()) {
      return this.nome();
    }
    return this.evento().repetido ? 'Excluir evento repetido?' : 'Excluir evento?';
  });
  protected readonly texto = computed(() =>
    this.confirmando() ? `${this.nome()} · ${this.quando()}. Não dá para desfazer.` : this.quando(),
  );

  protected pedirExclusao(): void {
    this.confirmando.set(true);
    this.envio.focar('.voltar');
  }

  protected voltar(): void {
    this.envio.aviso.set(null);
    this.confirmando.set(false);
    this.envio.focar('.excluir');
  }

  protected excluir(): void {
    if (this.envio.enviando()) {
      return;
    }
    const { id, repetido } = this.evento();
    this.envio.enviar(this.api.excluir(id, repetido ? this.alcance() : null), 'excluir', {
      gravado: () => this.fechado.emit({ mensagem: 'Evento excluído', recarregar: true }),
    });
  }

  protected fechar(): void {
    this.fechado.emit({ mensagem: '', recarregar: this.envio.incerto || this.envio.sumiu() });
  }

  /** Esc e "Fechar": na confirmação, volta ao detalhe. Durante o envio, a folha espera. */
  protected sair(): void {
    if (this.envio.enviando()) {
      return;
    }
    if (this.confirmando() && !this.envio.sumiu()) {
      this.voltar();
    } else {
      this.fechar();
    }
  }
}
