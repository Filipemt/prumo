import { Component, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { textoDaCarga } from '@areas/treino/dados/carga';
import type { FichaDeHoje } from '@areas/treino/dados/sessao-de-treino';
import { duracaoPorExtenso, horaDe } from '@areas/treino/dados/tempo';
import { TreinoDoDia } from '@areas/treino/dados/treino-do-dia';
import { avisoDaFalha } from '@areas/treino/telas/treino/avisos';
import { Alerta } from '@componentes/alerta/alerta';
import { BarraDeProgresso } from '@componentes/barra-de-progresso/barra-de-progresso';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { AREAS } from '@estrutura/areas';
import { FUSO } from '@nucleo/formato/fuso';
import { ConteudoDoPainel, EstadoDoPainel } from '../conteudo-do-painel/conteudo-do-painel';
import { PainelNaTela } from '../../dados/paineis';

type Exercicio = FichaDeHoje['exercicios'][number];

/** "4×10 · 60 kg"; sem última carga, só as séries. */
function valorDoExercicio({ series, repeticoes, pesoDoCorpo, ultimaCarga }: Exercicio): string {
  const carga = ultimaCarga === null ? null : `${textoDaCarga(ultimaCarga)} kg`;
  const complemento = pesoDoCorpo ? 'peso do corpo' : carga;
  return [`${series}×${repeticoes}`, complemento].filter(Boolean).join(' · ');
}

/** O painel "Treino de hoje": a ficha do dia, o treino em andamento, o concluído ou o descanso. */
@Component({
  selector: 'app-painel-treino',
  imports: [
    Alerta,
    BarraDeProgresso,
    Botao,
    CabecalhoDoPainel,
    ConteudoDoPainel,
    Esqueleto,
    LinhaDeDetalhe,
    RouterLink,
  ],
  providers: [TreinoDoDia],
  templateUrl: './painel-treino.html',
  styleUrl: './painel-treino.css',
})
export class PainelTreino {
  readonly painel = input.required<PainelNaTela>();

  protected readonly loja = inject(TreinoDoDia);
  private readonly router = inject(Router);
  private readonly fuso = inject(FUSO);

  protected readonly rota = `/${AREAS.treino.caminho}`;
  protected readonly ficha = computed(() => {
    const previa = this.loja.previa();
    return (
      previa && {
        ...previa,
        linhas: previa.exercicios.map((e) => ({ nome: e.nome, valor: valorDoExercicio(e) })),
      }
    );
  });
  /** O que se diz do treino de hoje, em andamento ou concluído. */
  protected readonly resumo = computed(() => {
    const treino = this.loja.treino();
    if (!treino) {
      return '';
    }
    if (!treino.fim) {
      return `Em andamento · iniciado às ${horaDe(treino.inicio, this.fuso())}`;
    }
    const horario = `${horaDe(treino.inicio, this.fuso())} – ${horaDe(treino.fim, this.fuso())}`;
    return `Concluído · ${horario} · ${duracaoPorExtenso(treino.duracaoSegundos!)}`;
  });
  protected readonly aviso = computed(() => {
    const falha = this.loja.falha();
    return falha ? avisoDaFalha(falha) : null;
  });

  constructor() {
    this.loja.carregar();
    effect(() => this.painel().estado.set(this.estadoDoPainel()));
  }

  protected iniciar(fichaId: number): void {
    this.loja.iniciar(fichaId, () => {
      // Quem já está indo para outra tela não é puxado de volta.
      if (!this.router.currentNavigation()) {
        void this.router.navigateByUrl(this.rota);
      }
    });
  }

  private estadoDoPainel(): EstadoDoPainel {
    switch (this.loja.estado()) {
      case 'carregando':
        return 'carregando';
      case 'erro':
        return { tentarDeNovo: () => this.loja.carregar() };
      default:
        return 'conteudo';
    }
  }
}
