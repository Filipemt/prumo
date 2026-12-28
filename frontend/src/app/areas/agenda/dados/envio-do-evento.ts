import { HttpErrorResponse } from '@angular/common/http';
import { ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import type { Aviso } from '@componentes/alerta/alerta';
import { falhaDeGravacao, semCerteza } from '@nucleo/envio/falha-de-gravacao';

/** Os nomes que a API dá aos campos recusados. */
export const CAMPOS_DA_API = [
  'titulo',
  'inicio',
  'fim',
  'repeticao',
  'cor',
  'local',
  'descricao',
] as const;

export type ErrosDaApi = Partial<Record<(typeof CAMPOS_DA_API)[number], string>>;

interface Respostas {
  gravado: () => void;
  /** A API recusou campos: quem usa mostra as mensagens. */
  recusado?: (erros: ErrosDaApi) => void;
  /** O evento não existe mais. O foco vai depois ao `.encerrar`. */
  sumiu?: () => void;
}

interface Problema {
  codigo?: string;
  detail?: string;
}

/**
 * O envio de uma folha de evento: o andamento e a falha. Só na construção do componente dono da
 * folha, que fica aberta até a resposta chegar.
 */
export class EnvioDoEvento {
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly enviando = signal(false);
  readonly aviso = signal<Aviso | null>(null);
  /** O evento não existe mais: não adianta repetir. */
  readonly sumiu = signal(false);
  /** A agenda se desconectou: é preciso conectar de novo. */
  readonly desconectada = signal(false);
  /** Alguma tentativa pode ter mudado a agenda sem a resposta chegar. */
  incerto = false;

  enviar(escrita: Observable<unknown>, acao: 'salvar' | 'excluir', respostas: Respostas): void {
    // Os campos ficam parados durante o envio; o foco sai deles antes, para não se perder.
    this.elemento.nativeElement.querySelector<HTMLElement>('.principal')?.focus();
    this.enviando.set(true);
    this.aviso.set(null);
    this.desconectada.set(false);
    escrita.subscribe({
      // O botão continua parado: a folha vai fechar.
      next: () => respostas.gravado(),
      error: (erro: HttpErrorResponse) => this.falhar(erro, acao, respostas),
    });
  }

  /** Depois de desenhar, porque o alvo pode ainda não existir ou estar parado. */
  focar(seletor: string): void {
    afterNextRender(
      () => this.elemento.nativeElement.querySelector<HTMLElement>(seletor)?.focus(),
      { injector: this.injetor },
    );
  }

  private falhar(erro: HttpErrorResponse, acao: string, { recusado, sumiu }: Respostas): void {
    // O 401 leva a Entrar (interceptor), que desfaz a tela inteira.
    if (erro.status === 401) {
      return;
    }
    this.enviando.set(false);
    const { codigo, detail } = (erro.error ?? {}) as Problema;
    if (codigo === 'AGENDA_DESCONECTADA' || codigo === 'AGENDA_RECONECTAR') {
      this.desconectada.set(true);
      this.aviso.set({
        titulo: detail ?? `Não foi possível ${acao}.`,
        texto: 'Conecte o Google Agenda de novo.',
      });
      return;
    }
    if (codigo === 'EVENTO_SOMENTE_LEITURA') {
      this.aviso.set({ titulo: detail ?? 'Só quem organizou pode mudar este evento.' });
      return;
    }
    const incerta = semCerteza(erro);
    this.incerto ||= incerta;
    const falha = falhaDeGravacao(
      erro,
      incerta
        ? {
            titulo: `Não houve confirmação ao ${acao}.`,
            texto: 'Confira a agenda antes de tentar de novo.',
          }
        : { titulo: `Não foi possível ${acao}.`, texto: 'Verifique a conexão e tente de novo.' },
      CAMPOS_DA_API,
    );
    this.sumiu.set(falha.sumiu);
    this.aviso.set(falha.aviso);
    if (Object.keys(falha.erros).length > 0) {
      recusado?.(falha.erros);
    } else if (falha.sumiu) {
      sumiu?.();
      this.focar('.encerrar');
    }
  }
}
