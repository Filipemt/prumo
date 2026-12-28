import { DOCUMENT } from '@angular/common';
import {
  Component,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { diaDaSemana } from '@nucleo/formato/datas';
import { TELA_DE_COMPUTADOR } from '@nucleo/tela-larga/tela-larga';
import { CargasDeHoje } from '../../componentes/cargas-de-hoje/cargas-de-hoje';
import { CarregandoTreino } from '../../componentes/carregando-treino/carregando-treino';
import { ExerciciosDoTreino } from '../../componentes/exercicios-do-treino/exercicios-do-treino';
import { FolhaDeDescartar } from '../../componentes/folha-de-descartar/folha-de-descartar';
import { FolhaDeEscolherFicha } from '../../componentes/folha-de-escolher-ficha/folha-de-escolher-ficha';
import { OpcoesDeFicha } from '../../componentes/opcoes-de-ficha/opcoes-de-ficha';
import { PainelDaFicha } from '../../componentes/painel-da-ficha/painel-da-ficha';
import { PainelDaSessao } from '../../componentes/painel-da-sessao/painel-da-sessao';
import { PainelDoConcluido } from '../../componentes/painel-do-concluido/painel-do-concluido';
import { opcoesDeFicha } from '../../dados/textos';
import { TreinoDoDia } from '../../dados/treino-do-dia';
import { avisoDaFalha } from './avisos';

interface Folha {
  tipo: 'trocar' | 'de-novo' | 'descartar';
  /** Quem abriu, para o foco voltar. */
  origem: HTMLElement;
}

/** Em que situação cada folha faz sentido. */
const SITUACAO_DA_FOLHA = { trocar: 'antes', 'de-novo': 'concluido', descartar: 'em-andamento' };

/** O treino do dia. */
@Component({
  selector: 'app-treino',
  imports: [
    Alerta,
    Botao,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CargasDeHoje,
    CarregandoTreino,
    EstadoDeErro,
    EstadoVazio,
    ExerciciosDoTreino,
    FolhaDeDescartar,
    FolhaDeEscolherFicha,
    Link,
    OpcoesDeFicha,
    Painel,
    PainelDaFicha,
    PainelDaSessao,
    PainelDoConcluido,
    RouterLink,
  ],
  providers: [TreinoDoDia],
  templateUrl: './treino.html',
  styleUrl: './treino.css',
})
export class Treino {
  protected readonly loja = inject(TreinoDoDia);
  protected readonly computador = inject(TELA_DE_COMPUTADOR);
  private readonly injetor = inject(Injector);
  private readonly documento = inject(DOCUMENT);
  private readonly cabecalho = viewChild.required(CabecalhoDeTela);

  protected readonly folha = signal<Folha | null>(null);
  /** A ficha pedida na folha "Trocar ficha", até a última carga dela chegar. */
  private readonly trocandoPara = signal<number | null>(null);
  /** A escolhida no dia de descanso; sem escolha, a primeira. */
  protected readonly noDescanso = signal<number | null>(null);

  protected readonly opcoes = computed(() => {
    const semana = this.loja.semana();
    return semana ? opcoesDeFicha(this.loja.fichas(), semana) : [];
  });
  protected readonly escolhidaNoDescanso = computed(
    () => this.opcoes().find((o) => o.id === this.noDescanso()) ?? this.opcoes()[0],
  );
  protected readonly nomeDoDia = computed(() => diaDaSemana(this.loja.dia()).toLowerCase());
  protected readonly titulo = computed(() => {
    const situacao = this.loja.situacao();
    if (situacao === 'descanso') {
      return 'Dia de descanso';
    }
    const nome = situacao === 'antes' ? this.loja.previa()?.nome : this.loja.treino()?.fichaNome;
    return nome ?? 'Treino do dia';
  });
  protected readonly comLinks = computed(() => {
    const situacao = this.loja.situacao();
    return (
      situacao === 'antes' ||
      situacao === 'descanso' ||
      (situacao === 'concluido' && !this.loja.corrigindo())
    );
  });
  protected readonly aviso = computed(() => {
    const falha = this.loja.falha();
    return falha ? avisoDaFalha(falha) : null;
  });
  protected readonly avisoDaTroca = computed(() =>
    this.loja.escolhendo() === 'erro'
      ? { titulo: 'Não foi possível trocar a ficha', texto: 'Verifique a conexão e tente de novo.' }
      : null,
  );
  protected readonly anuncio = computed(
    () =>
      ({ carregando: 'Carregando treino', conteudo: 'Treino carregado', erro: '' })[
        this.loja.estado()
      ],
  );

  constructor() {
    this.loja.carregar();
    // A folha sai quando o que ela pedia aconteceu, ou já não faz sentido.
    effect(() => {
      const folha = this.folha();
      if (folha && this.loja.situacao() !== SITUACAO_DA_FOLHA[folha.tipo]) {
        untracked(() => this.folha.set(null));
      }
    });
    effect(() => {
      const pedida = this.trocandoPara();
      if (pedida && !this.loja.escolhendo() && this.loja.previa()?.id === pedida) {
        untracked(() => this.fechar());
      }
    });
    this.manterOFoco();
  }

  protected abrir(tipo: Folha['tipo'], origem: HTMLElement): void {
    // Com um pedido em curso, a folha abriria sem responder a nada.
    if (this.loja.enviando()) {
      return;
    }
    this.loja.dispensarFalha();
    this.folha.set({ tipo, origem });
  }

  /** Com um pedido de gravação em curso a folha fica: fechada, o resultado se perderia. */
  protected fechar(): void {
    const folha = this.folha();
    if (!folha || this.loja.enviando()) {
      return;
    }
    this.trocandoPara.set(null);
    this.loja.cancelarEscolha();
    this.folha.set(null);
    afterNextRender(() => folha.origem.focus(), { injector: this.injetor });
  }

  protected trocar(fichaId: number): void {
    this.trocandoPara.set(fichaId);
    this.loja.escolher(fichaId);
  }

  /** Quando a tela muda e leva junto o controle que tinha o foco, ele vai para o título. */
  private manterOFoco(): void {
    let anterior: string | null = null;
    effect(() => {
      const situacao = this.loja.situacao();
      const falhou = this.loja.exercicios().some((e) => e.situacao === 'falhou');
      const atual = situacao && `${situacao} ${this.loja.corrigindo()} ${falhou}`;
      if (anterior && atual !== anterior) {
        afterNextRender(
          () => {
            const foco = this.documento.activeElement;
            if (!foco || foco === this.documento.body) {
              this.cabecalho().focarTitulo();
            }
          },
          { injector: this.injetor },
        );
      }
      anterior = atual;
    });
  }
}
