import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { Botao } from '@componentes/botao/botao';
import { CampoDeCor } from '@componentes/campo-de-cor/campo-de-cor';
import { CampoDeSelecao } from '@componentes/campo-de-selecao/campo-de-selecao';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { Interruptor } from '@componentes/interruptor/interruptor';
import { AgendaApi } from '../../dados/agenda-api';
import { OPCOES_DE_COR } from '../../dados/cores';
import { EnvioDoEvento, ErrosDaApi } from '../../dados/envio-do-evento';
import type { Alcance, Evento, PedidoDeEvento, Repeticao } from '../../dados/evento';
import type { Desfecho } from '../../dados/evento-aberto';
import { NOMES_DA_REPETICAO } from '../../dados/quando';
import {
  CAMPOS,
  CampoDoEvento,
  ErrosDoEvento,
  Rascunho,
  conferir,
  mudarDataInicial,
  rascunhoDe,
  rascunhoNovo,
} from '../../dados/rascunho';
import { EscolhaDoAlcance } from '../escolha-do-alcance/escolha-do-alcance';
import { FalhaDoEvento } from '../falha-do-evento/falha-do-evento';

/** Criar e editar um evento. No repetido, salvar pergunta antes em quais vale. */
@Component({
  selector: 'app-formulario-do-evento',
  imports: [
    Botao,
    CampoDeCor,
    CampoDeSelecao,
    CampoDeTexto,
    EscolhaDoAlcance,
    FalhaDoEvento,
    FolhaInferior,
    Interruptor,
  ],
  templateUrl: './formulario-do-evento.html',
  styleUrl: './formulario-do-evento.css',
})
export class FormularioDoEvento implements OnInit {
  /** `null` para criar. */
  readonly evento = input.required<Evento | null>();
  /** O dia e o horário sugeridos para o evento novo. */
  readonly dia = input.required<string>();
  readonly agora = input.required<number>();
  readonly fechado = output<Desfecho>();

  private readonly api = inject(AgendaApi);
  protected readonly envio = new EnvioDoEvento();

  protected readonly cores = OPCOES_DE_COR;
  protected readonly rascunho = signal<Rascunho>(rascunhoNovo('2000-01-01', 0));
  protected readonly erros = signal<ErrosDoEvento>({});
  /** O pedido já conferido, à espera de se escolher em quais eventos vale. */
  protected readonly pedido = signal<PedidoDeEvento | null>(null);
  protected readonly alcance = signal<Alcance>('SOMENTE_ESTE');

  /** "Personalizada" só aparece em quem já a tem: o Prumo não a cria. */
  protected readonly repeticoes = computed(() =>
    Object.entries(NOMES_DA_REPETICAO)
      .filter(([valor]) => valor !== 'PERSONALIZADA' || this.evento()?.repeticao === valor)
      .map(([valor, rotulo]) => ({ valor, rotulo })),
  );
  /** A regra é da série: mudá-la não vale para uma ocorrência só. */
  protected readonly mudaARepeticao = computed(() => !!this.pedido()?.repeticao);
  protected readonly alcances = computed<Alcance[]>(() =>
    this.mudaARepeticao()
      ? ['ESTE_E_SEGUINTES', 'TODOS']
      : ['SOMENTE_ESTE', 'ESTE_E_SEGUINTES', 'TODOS'],
  );
  protected readonly titulo = computed(() => {
    if (this.pedido()) {
      return 'Salvar em quais eventos?';
    }
    return this.evento() ? 'Editar evento' : 'Novo evento';
  });

  /** A inicial que o campo tinha antes de esvaziar: dela se mede o quanto a final anda. */
  private inicialApagada = '';

  ngOnInit(): void {
    const evento = this.evento();
    this.rascunho.set(evento ? rascunhoDe(evento) : rascunhoNovo(this.dia(), this.agora()));
  }

  protected mudar<Campo extends keyof Rascunho>(campo: Campo, valor: Rascunho[Campo]): void {
    this.rascunho.update((rascunho) => ({ ...rascunho, [campo]: valor }));
    // O erro de um fim antes do início sai ao mexer em qualquer das quatro pontas.
    const pontas: CampoDoEvento[] = ['dataInicial', 'horaInicial', 'dataFinal', 'horaFinal'];
    const limpar = campo === 'diaInteiro' || pontas.includes(campo as CampoDoEvento);
    this.erros.update((erros) => {
      const resto = { ...erros };
      (limpar ? pontas : [campo as CampoDoEvento]).forEach((nome) => delete resto[nome]);
      return resto;
    });
  }

  protected mudarInicio(data: string): void {
    // O `input type=date` informa "" no meio da digitação (o "0" de "05").
    const antes = this.rascunho().dataInicial || this.inicialApagada;
    this.inicialApagada = data ? '' : antes;
    this.rascunho.update((rascunho) => mudarDataInicial({ ...rascunho, dataInicial: antes }, data));
    this.mudar('dataInicial', data);
  }

  /** A final escolhida à mão fica como está. */
  protected mudarFinal(data: string): void {
    this.inicialApagada = '';
    this.mudar('dataFinal', data);
  }

  protected mudarRepeticao(valor: string): void {
    this.mudar('repeticao', valor as Repeticao);
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    if (this.envio.enviando() || this.envio.sumiu()) {
      return;
    }
    this.envio.aviso.set(null);
    const conferido = conferir(this.rascunho(), this.evento());
    if ('erros' in conferido) {
      this.apontar(conferido.erros);
      return;
    }
    if (this.evento()?.repetido) {
      this.pedido.set(conferido.pedido);
      this.alcance.set(this.alcances()[0]);
      this.envio.focar('input[name="alcance"]:checked');
      return;
    }
    this.enviar(conferido.pedido, null);
  }

  protected confirmar(): void {
    const pedido = this.pedido();
    if (pedido && !this.envio.enviando()) {
      this.enviar(pedido, this.alcance());
    }
  }

  protected voltar(): void {
    this.envio.aviso.set(null);
    this.pedido.set(null);
    this.envio.focar('.principal');
  }

  protected fechar(): void {
    this.fechado.emit({ mensagem: '', recarregar: this.envio.incerto || this.envio.sumiu() });
  }

  /** Esc: na pergunta do alcance, volta ao formulário. Durante o envio, a folha espera. */
  protected sair(): void {
    if (this.envio.enviando()) {
      return;
    }
    if (this.pedido()) {
      this.voltar();
    } else {
      this.fechar();
    }
  }

  private enviar(pedido: PedidoDeEvento, alcance: Alcance | null): void {
    const original = this.evento();
    const escrita = original
      ? this.api.editar(original.id, pedido, alcance)
      : this.api.criar(pedido);
    this.envio.enviar(escrita, 'salvar', {
      gravado: () => this.fechado.emit({ mensagem: 'Evento salvo', recarregar: true }),
      recusado: (erros) => this.recusar(erros),
      // O que foi digitado continua à vista, para quem quiser copiar.
      sumiu: () => this.pedido.set(null),
    });
  }

  private recusar({ inicio, fim, ...outros }: ErrosDaApi): void {
    this.pedido.set(null);
    this.apontar({ ...outros, dataInicial: inicio, dataFinal: fim });
  }

  private apontar(erros: ErrosDoEvento): void {
    this.erros.set(erros);
    const primeiro = CAMPOS.find((campo) => erros[campo]);
    this.envio.focar(`[name="${primeiro}"]`);
  }
}
