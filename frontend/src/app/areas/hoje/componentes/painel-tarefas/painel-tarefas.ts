import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerta } from '@componentes/alerta/alerta';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { EtiquetaDaTarefa, LinhaDeTarefa } from '@componentes/linha-de-tarefa/linha-de-tarefa';
import { Link } from '@componentes/link/link';
import { etiquetaDoPrazo } from '@areas/tarefas/dados/etiqueta-do-prazo';
import { ListaDeTarefas } from '@areas/tarefas/dados/lista-de-tarefas';
import { Tarefa } from '@areas/tarefas/dados/tarefa';
import { AREAS } from '@estrutura/areas';
import { ConteudoDoPainel } from '../conteudo-do-painel/conteudo-do-painel';
import { PainelNaTela } from '../../dados/paineis';

const DIARIA: EtiquetaDaTarefa = { tipo: 'diaria', rotulo: 'Diária' };

/** O painel "Tarefas" de Hoje: as diárias e as avulsas do dia, para marcar ali mesmo. */
@Component({
  selector: 'app-painel-tarefas',
  imports: [
    Alerta,
    CabecalhoDoPainel,
    ConteudoDoPainel,
    Esqueleto,
    LinhaDeTarefa,
    Link,
    RouterLink,
  ],
  templateUrl: './painel-tarefas.html',
  styleUrl: './painel-tarefas.css',
})
export class PainelTarefas {
  readonly painel = input.required<PainelNaTela>();
  /** A mesma contagem do "Feito hoje", quem a faz é a tela. */
  readonly feitas = input.required<number>();
  readonly total = input.required<number>();

  protected readonly lista = inject(ListaDeTarefas);
  protected readonly rota = `/${AREAS.tarefas.caminho}`;
  protected readonly tarefas = computed(() => [...this.lista.diarias(), ...this.lista.avulsas()]);
  protected readonly esqueletos = [1, 2, 3, 4];

  constructor() {
    effect(() => {
      const estado = this.lista.estado();
      this.painel().estado.set(
        estado === 'erro'
          ? { tentarDeNovo: () => this.lista.carregar() }
          : estado === 'conteudo' && this.total() === 0
            ? 'vazio'
            : estado,
      );
    });
  }

  protected etiqueta({ tipo, prazo }: Tarefa): EtiquetaDaTarefa | null {
    return tipo === 'DIARIA' ? DIARIA : etiquetaDoPrazo(prazo, this.lista.dia());
  }
}
