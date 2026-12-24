import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Observable } from 'rxjs';
import { Alerta, Aviso } from '../componentes/alerta';
import { Botao } from '../componentes/botao';
import { CampoDeSelecao } from '../componentes/campo-de-selecao';
import { CampoDeTexto } from '../componentes/campo-de-texto';
import { CampoNumerico } from '../componentes/campo-numerico';
import { FolhaInferior } from '../componentes/folha-inferior';
import { Link } from '../componentes/link';
import { ReservaNoTopo } from '../componentes/reserva-no-topo';
import { diaEMes, hojeEmSaoPaulo } from '../formato/datas';
import { emReais } from '../formato/dinheiro';
import { RELOGIO } from '../formato/relogio';
import { EnviosFalhos } from './envios-falhos';
import { falhaDeGravacao, semCerteza } from './falha-de-gravacao';
import { LancamentosApi } from './lancamentos-api';
import { CAMPOS, ErrosDoRascunho, Rascunho, TIPOS, conferir, rascunhoDe } from './rascunho';
import { Categoria, Lancamento } from './resumo';

interface Envio {
  acao: 'salvar' | 'excluir';
  /** Como o envio é chamado no aviso, se falhar com o formulário fechado. */
  qual: string;
}

function nomeDoEnvio({ tipo, valor, data }: Pick<Lancamento, 'tipo' | 'valor' | 'data'>): string {
  const rotulo = TIPOS.find((opcao) => opcao.valor === tipo)?.rotulo;
  return `${rotulo} de ${emReais(valor)} em ${diaEMes(data)}`;
}

/**
 * Lançar, editar e excluir, numa folha inferior. Quem o usa o cria para abrir e o remove quando
 * ele avisa `fechado`; depois de gravar, `LancamentosApi.versao` diz para buscar os valores.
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
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private aberto = true;
  /** Algum envio deste formulário pode ter sido gravado sem a resposta chegar. */
  private incerto = false;

  protected readonly falhas = this.api.falhasTardias;
  protected readonly tipos = TIPOS;
  /** O dia pode virar com o formulário aberto: é relido ao usar um campo e ao salvar. */
  protected readonly hoje = signal(hojeEmSaoPaulo(this.relogio()));
  protected readonly rascunho = signal<Rascunho>(rascunhoDe(null, this.hoje()));
  protected readonly erros = signal<ErrosDoRascunho>({});
  protected readonly aviso = signal<Aviso | null>(null);
  protected readonly sumiu = signal(false);
  /** O pedido em curso, se houver: é ele que dá o texto do botão. */
  protected readonly enviando = signal<Envio['acao'] | null>(null);
  protected readonly confirmando = signal(false);

  private readonly categorias = signal<Categoria[] | null>(null);
  protected readonly semCategorias = signal(false);
  /** Até a lista chegar, o gasto em edição já mostra a própria categoria. */
  protected readonly opcoes = computed(() => {
    const propria = this.lancamento()?.categoria;
    const categorias = this.categorias() ?? (propria ? [propria] : []);
    return categorias.map(({ id, nome }) => ({ valor: String(id), rotulo: nome }));
  });

  protected readonly titulo = computed(() => {
    if (this.confirmando()) {
      return 'Excluir lançamento?';
    }
    return this.lancamento() ? 'Editar lançamento' : 'Novo lançamento';
  });
  /** O que será excluído, como está gravado. */
  protected readonly texto = computed(() => {
    const gravado = this.lancamento();
    if (!this.confirmando() || !gravado) {
      return '';
    }
    const nome =
      gravado.descricao ||
      gravado.categoria?.nome ||
      TIPOS.find(({ valor }) => valor === gravado.tipo)?.rotulo;
    return `${nome} · ${emReais(gravado.valor)} · ${diaEMes(gravado.data)}. Não dá para desfazer.`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.aberto = false;
      if (this.incerto) {
        this.api.atualizar();
      }
    });
  }

  ngOnInit(): void {
    this.rascunho.set(rascunhoDe(this.lancamento(), this.hoje()));
    this.carregarCategorias();
  }

  protected carregarCategorias(): void {
    this.semCategorias.set(false);
    this.api.categorias().subscribe({
      next: (categorias) => this.categorias.set(categorias),
      error: () => this.semCategorias.set(true),
    });
  }

  protected atualizarHoje(): string {
    this.hoje.set(hojeEmSaoPaulo(this.relogio()));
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
    this.enviar(
      gravado ? this.api.editar(gravado.id, pedido) : this.api.criar(pedido, this.chave),
      {
        acao: 'salvar',
        qual: nomeDoEnvio(pedido),
      },
    );
  }

  protected pedirExclusao(): void {
    this.aviso.set(null);
    this.confirmando.set(true);
    this.focar('.voltar');
  }

  protected voltar(): void {
    this.aviso.set(null);
    this.confirmando.set(false);
    this.focar('.excluir');
  }

  protected excluir(): void {
    const gravado = this.lancamento();
    if (this.enviando() || !gravado) {
      return;
    }
    this.aviso.set(null);
    this.enviar(this.api.excluir(gravado.id), { acao: 'excluir', qual: nomeDoEnvio(gravado) });
  }

  /** Esc: na confirmação, volta ao formulário; nele, fecha. */
  protected sair(): void {
    if (this.confirmando() && !this.sumiu()) {
      this.voltar();
    } else {
      this.fechado.emit();
    }
  }

  private enviar(escrita: Observable<unknown>, envio: Envio): void {
    const { acao } = envio;
    // Os campos ficam parados durante o envio; o foco sai deles antes, para não se perder.
    this.elemento.nativeElement.querySelector<HTMLElement>('.principal')?.focus();
    this.enviando.set(acao);
    // Sem cancelar ao fechar: o pedido pode já ter sido gravado.
    escrita.subscribe({
      next: () => {
        // A tela já busca os valores depois de gravar.
        this.incerto = false;
        if (this.aberto) {
          this.gravado.emit(acao === 'salvar' ? 'Lançamento salvo' : 'Lançamento excluído');
          this.fechado.emit();
        }
      },
      error: (erro: HttpErrorResponse) => this.falhar(erro, envio),
    });
  }

  private falhar(erro: HttpErrorResponse, { acao, qual }: Envio): void {
    // O 401 leva a Entrar (interceptor), que desfaz a tela inteira.
    if (erro.status === 401) {
      return;
    }
    const incerta = semCerteza(erro);
    if (!this.aberto) {
      const houve = incerta ? 'não houve confirmação ao' : 'não foi possível';
      this.api.avisarFalha(`${qual}: ${houve} ${acao}.`);
      return;
    }
    this.incerto ||= incerta;
    const falha = falhaDeGravacao(
      erro,
      incerta
        ? {
            titulo: `Não houve confirmação ao ${acao}.`,
            texto: 'Tente de novo ou feche e confira a lista.',
          }
        : { titulo: `Não foi possível ${acao}.`, texto: 'Verifique a conexão e tente de novo.' },
    );
    this.enviando.set(null);
    this.sumiu.set(falha.sumiu);
    this.aviso.set(falha.aviso);
    if (Object.keys(falha.erros).length > 0) {
      this.confirmando.set(false);
      this.apontar(falha.erros);
    } else if (falha.sumiu) {
      this.focar('.fechar');
    }
  }

  /** O botão do aviso sumiu: o foco segue dentro da folha. */
  protected focarNaFolha(): void {
    this.focar('[name="tipo"]:enabled, .principal, .voltar, .fechar');
  }

  private apontar(erros: ErrosDoRascunho): void {
    this.erros.set(erros);
    const primeiro = CAMPOS.find((campo) => erros[campo]);
    this.focar(`[name="${primeiro}"]`);
  }

  /** Depois de desenhar, porque o alvo pode ainda não existir ou estar parado. */
  private focar(seletor: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(seletor)?.focus(),
      { injector: this.injetor },
    );
  }
}
