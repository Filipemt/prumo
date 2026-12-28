import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CampoDeSelecao } from '@componentes/campo-de-selecao/campo-de-selecao';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { SeletorDeTipoDeTarefa } from '@componentes/seletor-de-tipo-de-tarefa/seletor-de-tipo-de-tarefa';
import { ListaDeTarefas } from '@areas/tarefas/dados/lista-de-tarefas';
import { TipoDeTarefa } from '@areas/tarefas/dados/tarefa';

interface Erros {
  titulo?: string;
  prazo?: string;
}

/** A folha "Nova tarefa". Quem a usa a cria para abrir e a remove quando ela avisa `fechado`. */
@Component({
  selector: 'app-formulario-da-tarefa',
  imports: [Alerta, Botao, CampoDeSelecao, CampoDeTexto, FolhaInferior, SeletorDeTipoDeTarefa],
  templateUrl: './formulario-da-tarefa.html',
  styleUrl: './formulario-da-tarefa.css',
})
export class FormularioDaTarefa {
  readonly fechado = output();
  /** Antes de `fechado`. */
  readonly gravado = output();

  protected readonly lista = inject(ListaDeTarefas);
  private readonly destruido = inject(DestroyRef);
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly tipo = signal<TipoDeTarefa>('AVULSA');
  protected readonly titulo = signal('');
  protected readonly prazo = signal('');
  protected readonly erros = signal<Erros>({});
  protected readonly falhou = signal(false);
  protected readonly enviando = signal(false);

  /** Com o envio em curso a folha fica: fechada, uma falha passaria sem aviso. */
  protected sair(): void {
    if (!this.enviando()) {
      this.fechado.emit();
    }
  }

  protected salvar(evento: Event): void {
    evento.preventDefault();
    if (this.enviando()) {
      return;
    }
    this.falhou.set(false);
    const titulo = this.titulo().trim();
    if (!titulo) {
      this.apontar({ titulo: 'Escreva o título da tarefa.' });
      return;
    }
    const tipo = this.tipo();
    const prazo = (tipo === 'AVULSA' && this.prazo()) || null;
    // Os campos param durante o envio; o foco sai deles antes, para não se perder.
    this.elemento.querySelector<HTMLElement>('.salvar')?.focus();
    this.enviando.set(true);
    // Sem chave de repetição na API: um envio por vez.
    this.lista
      .criar({ tipo, titulo, prazo })
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: () => {
          // Sem a lista na tela, a nova não teria onde aparecer.
          if (this.lista.estado() !== 'conteudo') {
            this.lista.carregar();
          }
          this.gravado.emit();
          this.fechado.emit();
        },
        error: (erro: HttpErrorResponse) => this.falhar(erro),
      });
  }

  private falhar({ status, error }: HttpErrorResponse): void {
    // O 401 leva a Entrar (interceptor), que desfaz a tela inteira.
    if (status === 401) {
      return;
    }
    this.enviando.set(false);
    const { titulo, prazo } = (error as { erros?: Erros } | null)?.erros ?? {};
    if (status === 400 && (titulo || prazo)) {
      this.apontar({ titulo, prazo });
    } else {
      this.falhou.set(true);
    }
  }

  private apontar(erros: Erros): void {
    this.erros.set(erros);
    const campo = erros.titulo ? 'titulo' : 'prazo';
    // Depois de desenhar, porque o campo pode ainda estar parado.
    afterNextRender(() => this.elemento.querySelector<HTMLElement>(`[name="${campo}"]`)?.focus(), {
      injector: this.injetor,
    });
  }
}
