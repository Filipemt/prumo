import { HttpErrorResponse } from '@angular/common/http';
import type { Aviso } from '../componentes/alerta';
import { CAMPOS, ErrosDoRascunho } from './rascunho';

export interface FalhaDeGravacao {
  /** Mensagens a mostrar junto dos campos. */
  erros: ErrosDoRascunho;
  /** Mensagem geral; `null` quando tudo coube nos campos. */
  aviso: Aviso | null;
  /** O lançamento não existe mais: não adianta repetir. */
  sumiu: boolean;
}

/**
 * Rede, tempo esgotado, erro do servidor ou sucesso com o corpo ilegível: o pedido pode ter sido
 * gravado. Uma recusa (400, 409) garante que não foi.
 */
export function semCerteza({ status }: HttpErrorResponse): boolean {
  return status === 0 || status === 408 || status >= 500 || (status >= 200 && status < 300);
}

/** Traduz o `problem+json` da API. Falha de conexão ou do servidor leva o aviso `generico`. */
export function falhaDeGravacao(erro: HttpErrorResponse, generico: Aviso): FalhaDeGravacao {
  const corpo = erro.error as { detail?: string; erros?: Record<string, string> } | null;
  const falha: FalhaDeGravacao = { erros: {}, aviso: generico, sumiu: erro.status === 404 };
  if (erro.status === 400) {
    for (const campo of CAMPOS) {
      const mensagem = corpo?.erros?.[campo];
      if (mensagem) {
        falha.erros[campo] = mensagem;
      }
    }
    if (Object.keys(falha.erros).length > 0) {
      falha.aviso = null;
    }
  }
  // Nestes a mensagem da API é para quem usa: saldo negativo (409), sumiu (404) e recusa (400).
  if ([400, 404, 409].includes(erro.status) && falha.aviso && corpo?.detail) {
    falha.aviso = { titulo: corpo.detail };
  }
  return falha;
}
