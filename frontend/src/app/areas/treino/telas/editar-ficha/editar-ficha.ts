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
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { BotaoIcone } from '@componentes/botao-icone/botao-icone';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { CampoNumerico } from '@componentes/campo-numerico/campo-numerico';
import { ErroDeCampo } from '@componentes/erro-de-campo/erro-de-campo';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { Interruptor } from '@componentes/interruptor/interruptor';
import { LinhaDeExercicioDaFicha } from '@componentes/linha-de-exercicio-da-ficha/linha-de-exercicio-da-ficha';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { Arrastar } from '@nucleo/arraste/arrastar';
import { falhaDeGravacao, semCerteza } from '@nucleo/envio/falha-de-gravacao';
import { TELA_LARGA } from '@nucleo/tela-larga/tela-larga';
import { forkJoin } from 'rxjs';
import { CampoDeExercicio } from '../../componentes/campo-de-exercicio/campo-de-exercicio';
import { FolhaDeExcluirFicha } from '../../componentes/folha-de-excluir-ficha/folha-de-excluir-ficha';
import {
  ErrosDaFicha,
  ExercicioEmEdicao,
  MAXIMO_DE_EXERCICIOS,
  Rascunho,
  camposDaApi,
  errosDaApi,
  exercicioNovo,
  pedidoDe,
  rascunhoDe,
  resumoDoExercicio,
  validar,
} from '../../dados/rascunho';
import { diasDaFicha, efeitoDaExclusao, emLista, quantidadeDeExercicios } from '../../dados/textos';
import { TreinoApi } from '../../dados/treino-api';

/** Ficha nova ou existente. Nada é gravado antes de "Salvar". */
@Component({
  selector: 'app-editar-ficha',
  imports: [
    Alerta,
    Botao,
    BotaoIcone,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CampoDeExercicio,
    CampoDeTexto,
    CampoNumerico,
    ErroDeCampo,
    Esqueleto,
    EstadoDeErro,
    FolhaDeExcluirFicha,
    Interruptor,
    LinhaDeDetalhe,
    LinhaDeExercicioDaFicha,
    Link,
    Painel,
    RouterLink,
    VazioCompacto,
  ],
  templateUrl: './editar-ficha.html',
  styleUrls: ['./editar-ficha.css', './exercicios.css'],
})
export class EditarFicha implements OnInit {
  /** Da rota; ausente na ficha nova. */
  readonly id = input<string>();

  private readonly api = inject(TreinoApi);
  private readonly router = inject(Router);
  private readonly injetor = inject(Injector);
  private readonly destruicao = inject(DestroyRef);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly linhas = viewChild<ElementRef<HTMLElement>>('linhas');
  protected readonly larga = inject(TELA_LARGA);

  protected readonly estado = signal<'carregando' | 'conteudo' | 'erro' | 'sumiu'>('carregando');
  protected readonly rascunho = signal<Rascunho>({ nome: '', descricao: '', exercicios: [] });
  protected readonly erros = signal<ErrosDaFicha>({});
  protected readonly aviso = signal<Aviso | null>(null);
  protected readonly salvando = signal(false);
  protected readonly excluindo = signal(false);
  /** A linha com os campos à vista. */
  protected readonly aberta = signal<number | null>(null);
  protected readonly anuncio = signal('');
  /** O nome gravado, para o título e a confirmação de exclusão. */
  protected readonly nomeGravado = signal('');
  private readonly dias = signal<string[]>([]);
  private destruida = false;

  protected readonly textoDosDias = computed(() => emLista(this.dias()));
  protected readonly efeito = computed(() => efeitoDaExclusao(this.nomeGravado(), this.dias()));
  protected readonly quantidade = computed(() =>
    quantidadeDeExercicios(this.rascunho().exercicios.length),
  );
  protected readonly cheia = computed(
    () => this.rascunho().exercicios.length >= MAXIMO_DE_EXERCICIOS,
  );
  protected readonly arraste = new Arrastar((chaves) => this.ordenar(chaves));
  /** Enquanto se arrasta, a ordem é a do gesto. */
  protected readonly exercicios = computed(() => {
    const { exercicios } = this.rascunho();
    const ids = this.arraste.atual()?.ids;
    return ids ? this.naOrdem(exercicios, ids) : exercicios;
  });
  protected readonly resumo = resumoDoExercicio;

  constructor() {
    this.destruicao.onDestroy(() => (this.destruida = true));
  }

  ngOnInit(): void {
    this.carregar();
  }

  protected carregar(): void {
    const id = this.id();
    if (!id) {
      this.estado.set('conteudo');
      return;
    }
    this.estado.set('carregando');
    forkJoin({ ficha: this.api.ficha(id), semana: this.api.semana() })
      .pipe(takeUntilDestroyed(this.destruicao))
      .subscribe({
        next: ({ ficha, semana }) => {
          this.rascunho.set(rascunhoDe(ficha));
          this.nomeGravado.set(ficha.nome);
          this.dias.set(diasDaFicha(semana, ficha.id));
          this.estado.set('conteudo');
        },
        // 400 é um endereço que nem número é.
        error: ({ status }: HttpErrorResponse) =>
          this.estado.set(status === 404 || status === 400 ? 'sumiu' : 'erro'),
      });
  }

  protected mudar(mudanca: Partial<Rascunho>): void {
    this.rascunho.update((rascunho) => ({ ...rascunho, ...mudanca }));
  }

  protected mudarExercicio(chave: number, mudanca: Partial<ExercicioEmEdicao>): void {
    this.rascunho.update((rascunho) => ({
      ...rascunho,
      exercicios: rascunho.exercicios.map((e) => (e.chave === chave ? { ...e, ...mudanca } : e)),
    }));
  }

  protected adicionar(): void {
    if (this.cheia()) {
      return;
    }
    const novo = exercicioNovo();
    this.mudar({ exercicios: [...this.rascunho().exercicios, novo] });
    this.abrir(novo.chave);
  }

  protected abrir(chave: number): void {
    this.aberta.set(chave);
    this.depoisDeDesenhar(() =>
      this.elemento.querySelector<HTMLElement>('li.aberta input')?.focus(),
    );
  }

  protected remover(chave: number): void {
    this.mudar({ exercicios: this.rascunho().exercicios.filter((e) => e.chave !== chave) });
    this.aberta.set(null);
    this.depoisDeDesenhar(() => this.elemento.querySelector<HTMLElement>('.adicionar')?.focus());
  }

  protected pegar(evento: PointerEvent, chave: number): void {
    const chaves = this.rascunho().exercicios.map((e) => e.chave);
    this.arraste.comecar(evento, chave, chaves, this.linhas()!.nativeElement);
  }

  protected moverPorTecla(chave: number, passo: -1 | 1): void {
    const chaves = this.rascunho().exercicios.map((e) => e.chave);
    const de = chaves.indexOf(chave);
    const para = de + passo;
    if (para < 0 || para >= chaves.length) {
      return;
    }
    [chaves[de], chaves[para]] = [chaves[para], chaves[de]];
    this.ordenar(chaves);
    this.anuncio.set(`Exercício movido para a posição ${para + 1} de ${chaves.length}`);
    // Mudar a linha de lugar pode tirar o foco da alça.
    this.depoisDeDesenhar(() =>
      this.elemento.querySelectorAll<HTMLElement>('.alca')[para]?.focus(),
    );
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    if (this.salvando()) {
      return;
    }
    const rascunho = this.rascunho();
    const erros = validar(rascunho);
    this.aviso.set(null);
    if (Object.keys(erros).length) {
      this.mostrarErros(erros);
      return;
    }
    this.erros.set({});
    this.salvando.set(true);
    // Sem cancelar ao sair: o pedido pode já ter sido gravado.
    this.api.salvar(this.id(), pedidoDe(rascunho)).subscribe({
      next: () => this.voltar(),
      error: (erro: HttpErrorResponse) => this.recusar(erro, rascunho.exercicios),
    });
  }

  /** Depois de salvar ou excluir; quem já saiu da tela fica onde está. */
  protected voltar(): void {
    if (!this.destruida) {
      void this.router.navigateByUrl('/treino/fichas');
    }
  }

  private recusar(erro: HttpErrorResponse, enviados: ExercicioEmEdicao[]): void {
    this.salvando.set(false);
    // Criar de novo sem saber se a primeira vez gravou faria duas fichas.
    const conferir = !this.id() && semCerteza(erro);
    const generico = {
      titulo: 'Não foi possível salvar a ficha',
      texto: conferir
        ? 'Verifique a conexão e confira em Fichas antes de salvar de novo.'
        : 'Verifique a conexão e tente de novo.',
    };
    const falha = falhaDeGravacao(erro, generico, camposDaApi(enviados.length));
    this.aviso.set(falha.aviso);
    this.mostrarErros(errosDaApi(falha.erros, enviados));
  }

  /** Abre a primeira linha com erro e leva o foco ao primeiro campo recusado. */
  private mostrarErros(erros: ErrosDaFicha): void {
    this.erros.set(erros);
    const comErro = this.rascunho().exercicios.find(({ chave }) =>
      Object.keys(erros).some((campo) => campo.startsWith(`${chave}.`)),
    );
    if (comErro && !erros['nome'] && !erros['descricao']) {
      this.aberta.set(comErro.chave);
    }
    this.depoisDeDesenhar(() =>
      this.elemento.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );
  }

  private ordenar(chaves: number[]): void {
    this.mudar({ exercicios: this.naOrdem(this.rascunho().exercicios, chaves) });
  }

  private naOrdem(exercicios: ExercicioEmEdicao[], chaves: number[]): ExercicioEmEdicao[] {
    return [...exercicios].sort((a, b) => chaves.indexOf(a.chave) - chaves.indexOf(b.chave));
  }

  private depoisDeDesenhar(acao: () => void): void {
    afterNextRender(acao, { injector: this.injetor });
  }
}
