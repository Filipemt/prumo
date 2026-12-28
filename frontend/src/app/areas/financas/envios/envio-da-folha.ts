import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { Aviso } from '@componentes/alerta/alerta';
import { falhaDeGravacao, semCerteza } from '@nucleo/envio/falha-de-gravacao';
import { LancamentosApi } from '../dados/lancamentos-api';

interface Envio<Resposta, Campo extends string> {
  acao: 'salvar' | 'excluir';
  /** Como o envio é chamado no aviso, se falhar com o formulário fechado. */
  qual: string;
  /** Os campos que podem receber a mensagem de uma recusa. */
  campos: readonly Campo[];
  /** Só com o formulário ainda aberto. `repetido`: este `qual` já tinha ficado sem resposta. */
  gravado: (resposta: Resposta, repetido: boolean) => void;
  /** A API recusou campos: quem usa mostra as mensagens. */
  recusado: (erros: Partial<Record<Campo, string>>) => void;
}

/**
 * O envio de uma folha de Finanças: o andamento, a falha e o que fazer se ela fechar antes da
 * resposta. Só na construção do componente dono da folha.
 */
export class EnvioDaFolha {
  private readonly api = inject(LancamentosApi);
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private aberta = true;
  /** Os envios desta folha, por `qual`, que podem ter sido gravados sem a resposta chegar. */
  private readonly incertos = new Set<string>();

  /** O pedido em curso, se houver: é ele que dá o texto do botão. */
  readonly enviando = signal<'salvar' | 'excluir' | null>(null);
  readonly aviso = signal<Aviso | null>(null);
  /** O lançamento não existe mais: não adianta repetir. */
  readonly sumiu = signal(false);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.aberta = false;
      if (this.incertos.size) {
        this.api.atualizar();
      }
    });
  }

  enviar<Resposta, Campo extends string>(
    escrita: Observable<Resposta>,
    envio: Envio<Resposta, Campo>,
  ): void {
    // Os campos ficam parados durante o envio; o foco sai deles antes, para não se perder.
    this.elemento.nativeElement.querySelector<HTMLElement>('.principal')?.focus();
    this.enviando.set(envio.acao);
    // Sem cancelar ao fechar: o pedido pode já ter sido gravado.
    escrita.subscribe({
      next: (resposta) => {
        // A tela já busca os valores depois de gravar.
        const repetido = this.incertos.has(envio.qual);
        this.incertos.clear();
        if (this.aberta) {
          this.enviando.set(null);
          envio.gravado(resposta, repetido);
        }
      },
      error: (erro: HttpErrorResponse) => this.falhar(erro, envio),
    });
  }

  /** Depois de desenhar, porque o alvo pode ainda não existir ou estar parado. */
  focar(seletor: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(seletor)?.focus(),
      { injector: this.injetor },
    );
  }

  private falhar<Resposta, Campo extends string>(
    erro: HttpErrorResponse,
    { acao, qual, campos, recusado }: Envio<Resposta, Campo>,
  ): void {
    // O 401 leva a Entrar (interceptor), que desfaz a tela inteira.
    if (erro.status === 401) {
      return;
    }
    const incerta = semCerteza(erro);
    if (!this.aberta) {
      const houve = incerta ? 'não houve confirmação ao' : 'não foi possível';
      this.api.avisarFalha(`${qual}: ${houve} ${acao}.`);
      return;
    }
    if (incerta) {
      this.incertos.add(qual);
    }
    const falha = falhaDeGravacao(
      erro,
      incerta
        ? {
            titulo: `Não houve confirmação ao ${acao}.`,
            texto: 'Tente de novo ou feche e confira a lista.',
          }
        : { titulo: `Não foi possível ${acao}.`, texto: 'Verifique a conexão e tente de novo.' },
      campos,
    );
    this.enviando.set(null);
    this.sumiu.set(falha.sumiu);
    this.aviso.set(falha.aviso);
    if (Object.keys(falha.erros).length > 0) {
      recusado(falha.erros);
    } else if (falha.sumiu) {
      this.focar('.fechar');
    }
  }
}
