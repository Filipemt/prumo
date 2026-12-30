import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CampoDeSelecao } from '@componentes/campo-de-selecao/campo-de-selecao';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { CampoNumerico } from '@componentes/campo-numerico/campo-numerico';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Link } from '@componentes/link/link';
import { ReservaNoTopo } from '@componentes/reserva-no-topo/reserva-no-topo';
import { diaEMes, hojeNoFuso } from '@nucleo/formato/datas';
import { emReais } from '@nucleo/formato/dinheiro';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { EnvioDaFolha } from '../../envios/envio-da-folha';
import { EnviosFalhos } from '../envios-falhos/envios-falhos';
import { nomeDoTipo } from '../../dados/lancamento-na-tela';
import { LancamentosApi } from '../../dados/lancamentos-api';
import {
  CAMPOS,
  ErrosDoRascunho,
  Rascunho,
  TIPOS,
  conferir,
  ehEditavel,
  rascunhoDe,
} from './rascunho';
import { Categoria, Lancamento } from '../../dados/resumo';

function nomeDoEnvio({ tipo, valor, data }: Pick<Lancamento, 'tipo' | 'valor' | 'data'>): string {
  return `${nomeDoTipo(tipo)} de ${emReais(valor)} em ${diaEMes(data)}`;
}

/**
 * Lançar, editar e excluir, numa folha inferior; o ajuste só é visto e excluído. Quem o usa o cria
 * para abrir e o remove quando ele avisa `fechado`; depois de gravar, `LancamentosApi.versao` diz
 * para buscar os valores.
 */
@Component({
  selector: 'app-formulario-do-lancamento',
  imports: [
    Alerta,
    Botao,
    CampoDeSelecao,
    CampoDeTexto,
    CampoNumerico,
    EnviosFalhos,
    FolhaInferior,
    LinhaDeDetalhe,
    Link,
    ReservaNoTopo,
  ],
  templateUrl: './formulario-do-lancamento.html',
  styleUrl: './formulario-do-lancamento.css',
})
export class FormularioDoLancamento implements OnInit {
  /** `null` para lançar um novo. */
  readonly lancamento = input.required<Lancamento | null>();
  readonly fechado = output();
  /** Diz o que foi gravado, antes de `fechado`. */
  readonly gravado = output<string>();

  /** Uma por formulário: toda nova tentativa do mesmo lançamento leva a mesma. */
  private readonly chave = crypto.randomUUID();
  private readonly api = inject(LancamentosApi);
  private readonly relogio = inject(RELOGIO);
  private readonly fuso = inject(FUSO);
  private readonly envio = new EnvioDaFolha();

  protected readonly falhas = this.api.falhasTardias;
  protected readonly tipos = TIPOS;
  /** O dia pode virar com o formulário aberto: é relido ao usar um campo e ao salvar. */
  protected readonly hoje = signal(hojeNoFuso(this.relogio(), this.fuso()));
  protected readonly rascunho = signal<Rascunho>(rascunhoDe(null, this.hoje()));
  protected readonly erros = signal<ErrosDoRascunho>({});
  protected readonly aviso = this.envio.aviso;
  protected readonly sumiu = this.envio.sumiu;
  protected readonly enviando = this.envio.enviando;
  protected readonly confirmando = signal(false);

  private readonly categorias = signal<Categoria[] | null>(null);
  protected readonly semCategorias = signal(false);
  /** Até a lista chegar, o gasto em edição já mostra a própria categoria. */
  protected readonly opcoes = computed(() => {
    const propria = this.lancamento()?.categoria;
    const categorias = this.categorias() ?? (propria ? [propria] : []);
    return categorias.map(({ id, nome }) => ({ valor: String(id), rotulo: nome }));
  });

  /** O ajuste gravado, que não se edita: a folha mostra os dados dele. */
  protected readonly ajuste = computed(() => {
    const gravado = this.lancamento();
    if (!gravado || ehEditavel(gravado)) {
      return null;
    }
    const { tipo, valor, data } = gravado;
    const sinal = valor < 0 ? '−' : '+';
    return {
      nome: nomeDoTipo(tipo),
      diferenca: `${sinal} ${emReais(Math.abs(valor))}`,
      data: diaEMes(data),
    };
  });

  protected readonly titulo = computed(() => {
    if (this.confirmando()) {
      return 'Excluir lançamento?';
    }
    if (!this.lancamento()) {
      return 'Novo lançamento';
    }
    return this.ajuste()?.nome ?? 'Editar lançamento';
  });
  /** O que será excluído, como está gravado. */
  protected readonly texto = computed(() => {
    const gravado = this.lancamento();
    if (!this.confirmando() || !gravado) {
      return '';
    }
    const nome = gravado.descricao || gravado.categoria?.nome || nomeDoTipo(gravado.tipo);
    return `${nome} · ${emReais(gravado.valor)} · ${diaEMes(gravado.data)}. Não dá para desfazer.`;
  });

  ngOnInit(): void {
    this.rascunho.set(rascunhoDe(this.lancamento(), this.hoje()));
    if (!this.ajuste()) {
      this.carregarCategorias();
    }
  }

  protected carregarCategorias(): void {
    this.semCategorias.set(false);
    this.api.categorias().subscribe({
      next: (categorias) => this.categorias.set(categorias),
      error: () => this.semCategorias.set(true),
    });
  }

  protected atualizarHoje(): string {
    this.hoje.set(hojeNoFuso(this.relogio(), this.fuso()));
    return this.hoje();
  }

  protected mudar(campo: keyof Rascunho, valor: string): void {
    this.rascunho.update((rascunho) => ({ ...rascunho, [campo]: valor }));
    this.erros.update((erros) => ({ ...erros, [campo]: undefined }));
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando() || this.sumiu()) {
      return;
    }
    const conferido = conferir(this.rascunho(), this.atualizarHoje());
    this.aviso.set(null);
    if ('erros' in conferido) {
      this.apontar(conferido.erros);
      return;
    }
    const gravado = this.lancamento();
    const { pedido } = conferido;
    const escrita = gravado
      ? this.api.editar(gravado.id, pedido)
      : this.api.criar(pedido, this.chave);
    this.enviar(escrita, 'salvar', nomeDoEnvio(pedido));
  }

  protected pedirExclusao(): void {
    this.aviso.set(null);
    this.confirmando.set(true);
    this.envio.focar('.voltar');
  }

  protected voltar(): void {
    this.aviso.set(null);
    this.confirmando.set(false);
    this.envio.focar('.excluir');
  }

  protected excluir(): void {
    const gravado = this.lancamento();
    if (this.enviando() || !gravado) {
      return;
    }
    this.aviso.set(null);
    this.enviar(this.api.excluir(gravado.id), 'excluir', nomeDoEnvio(gravado));
  }

  /** Esc: na confirmação, volta ao formulário; nele, fecha. */
  protected sair(): void {
    if (this.confirmando() && !this.sumiu()) {
      this.voltar();
    } else {
      this.fechado.emit();
    }
  }

  private enviar(escrita: Observable<unknown>, acao: 'salvar' | 'excluir', qual: string): void {
    this.envio.enviar(escrita, {
      acao,
      qual,
      campos: CAMPOS,
      gravado: () => {
        this.gravado.emit(acao === 'salvar' ? 'Lançamento salvo' : 'Lançamento excluído');
        this.fechado.emit();
      },
      recusado: (erros) => {
        this.confirmando.set(false);
        this.apontar(erros);
      },
    });
  }

  /** O botão do aviso sumiu: o foco segue dentro da folha. */
  protected focarNaFolha(): void {
    this.envio.focar('[name="tipo"]:enabled, .principal, .voltar, .fechar');
  }

  private apontar(erros: ErrosDoRascunho): void {
    this.erros.set(erros);
    const primeiro = CAMPOS.find((campo) => erros[campo]);
    this.envio.focar(`[name="${primeiro}"]`);
  }
}
