import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { Link } from '@componentes/link/link';
import { falhaDeGravacao } from '@nucleo/envio/falha-de-gravacao';
import { ListaDeTarefas } from '../../dados/lista-de-tarefas';
import { Tarefa } from '../../dados/tarefa';
import { CampoDaTarefa, ErrosDaTarefa, validar } from '../../dados/validacao';

const CAMPOS: readonly CampoDaTarefa[] = ['titulo', 'prazo'];

/** A "Folha inferior" de uma tarefa: editar e, depois de confirmar, remover. */
@Component({
  selector: 'app-folha-da-tarefa',
  imports: [Alerta, Botao, CampoDeTexto, FolhaInferior, Link],
  templateUrl: './folha-da-tarefa.html',
  styleUrl: './folha-da-tarefa.css',
})
export class FolhaDaTarefa {
  readonly tarefa = input.required<Tarefa>();
  /** `true` quando a tarefa foi removida. */
  readonly fechada = output<boolean>();

  private readonly lista = inject(ListaDeTarefas);
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly titulo = linkedSignal(() => this.tarefa().titulo);
  protected readonly prazo = linkedSignal(() => this.tarefa().prazo ?? '');
  protected readonly dia = this.lista.dia;
  protected readonly erros = signal<ErrosDaTarefa>({});
  protected readonly aviso = signal<Aviso | null>(null);
  /** A tarefa não existe mais: não adianta repetir. */
  protected readonly sumiu = signal(false);
  protected readonly confirmando = signal(false);
  protected readonly enviando = signal<'salvar' | 'remover' | null>(null);

  protected readonly cabecalho = computed(() => {
    if (!this.confirmando()) {
      return { titulo: 'Editar tarefa', texto: '' };
    }
    const { titulo, tipo } = this.tarefa();
    const deixa = tipo === 'DIARIA' ? 'deixa de repetir a partir de hoje' : 'sai da lista';
    return {
      titulo: 'Remover tarefa?',
      texto: `“${titulo}” ${deixa}. Os dias já feitos continuam no histórico.`,
    };
  });

  protected salvar(evento: Event): void {
    evento.preventDefault();
    const erros = validar(this.titulo(), this.prazo(), this.dia());
    this.erros.set(erros);
    if (this.enviando() || Object.keys(erros).length) {
      return;
    }
    const pedido = { titulo: this.titulo().trim(), prazo: this.prazo() || null };
    this.enviar('salvar', this.lista.editar(this.tarefa(), pedido), false);
  }

  protected remover(): void {
    if (!this.enviando()) {
      this.enviar('remover', this.lista.remover(this.tarefa()), true);
    }
  }

  protected pedirRemocao(): void {
    this.aviso.set(null);
    this.confirmando.set(true);
    this.focar('.voltar');
  }

  protected voltar(): void {
    this.aviso.set(null);
    this.confirmando.set(false);
    this.focar('.remover');
  }

  /** Esc ou o gesto de voltar: na confirmação, volta à edição. */
  protected sair(): void {
    if (this.confirmando() && !this.sumiu()) {
      this.voltar();
    } else {
      this.fechada.emit(false);
    }
  }

  private enviar(
    acao: 'salvar' | 'remover',
    escrita: ReturnType<ListaDeTarefas['remover']>,
    removida: boolean,
  ): void {
    this.aviso.set(null);
    this.enviando.set(acao);
    // Sem cancelar ao fechar: o pedido pode já ter sido gravado.
    escrita.subscribe({
      next: () => this.fechada.emit(removida),
      error: (erro: HttpErrorResponse) => {
        this.enviando.set(null);
        const generico = {
          titulo: `Não foi possível ${acao} a tarefa`,
          texto: 'Verifique a conexão e tente de novo.',
        };
        const falha = falhaDeGravacao(erro, generico, CAMPOS);
        this.erros.set(falha.erros);
        this.aviso.set(falha.aviso);
        this.sumiu.set(falha.sumiu);
        if (falha.sumiu) {
          this.focar('.fechar');
        }
      },
    });
  }

  private focar(seletor: string): void {
    afterNextRender(() => this.elemento.querySelector<HTMLElement>(seletor)?.focus(), {
      injector: this.injetor,
    });
  }
}
