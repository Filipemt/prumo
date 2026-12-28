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
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CampoDeSelecao } from '@componentes/campo-de-selecao/campo-de-selecao';
import { CampoDeTexto } from '@componentes/campo-de-texto/campo-de-texto';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { SeletorDeTipoDeTarefa } from '@componentes/seletor-de-tipo-de-tarefa/seletor-de-tipo-de-tarefa';
import { ListaDeTarefas } from '@areas/tarefas/dados/lista-de-tarefas';
import { TipoDeTarefa } from '@areas/tarefas/dados/tarefa';
import { ErrosDaTarefa, validar } from '@areas/tarefas/dados/validacao';
import { falhaDeGravacao } from '@nucleo/envio/falha-de-gravacao';

const FALHA: Aviso = {
  titulo: 'Não foi possível salvar a tarefa',
  texto: 'O que você escreveu foi mantido. Tente de novo.',
};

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
  protected readonly erros = signal<ErrosDaTarefa>({});
  protected readonly aviso = signal<Aviso | null>(null);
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
    this.aviso.set(null);
    const tipo = this.tipo();
    const titulo = this.titulo().trim();
    const prazo = tipo === 'AVULSA' ? this.prazo() : '';
    const erros = validar(titulo, prazo, this.lista.dia());
    if (Object.keys(erros).length > 0) {
      this.apontar(erros);
      return;
    }
    // Os campos param durante o envio; o foco sai deles antes, para não se perder.
    this.elemento.querySelector<HTMLElement>('.salvar')?.focus();
    this.enviando.set(true);
    // Sem chave de repetição na API: um envio por vez.
    this.lista
      .criar({ tipo, titulo, prazo: prazo || null })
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

  private falhar(erro: HttpErrorResponse): void {
    // O 401 leva a Entrar (interceptor), que desfaz a tela inteira.
    if (erro.status === 401) {
      return;
    }
    this.enviando.set(false);
    const { erros, aviso } = falhaDeGravacao(erro, FALHA, ['titulo', 'prazo']);
    this.aviso.set(aviso);
    if (Object.keys(erros).length > 0) {
      this.apontar(erros);
    }
  }

  private apontar(erros: ErrosDaTarefa): void {
    this.erros.set(erros);
    const campo = erros.titulo ? 'titulo' : 'prazo';
    // Depois de desenhar, porque o campo pode ainda estar parado.
    afterNextRender(() => this.elemento.querySelector<HTMLElement>(`[name="${campo}"]`)?.focus(), {
      injector: this.injetor,
    });
  }
}
