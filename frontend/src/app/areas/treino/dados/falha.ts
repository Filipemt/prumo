import type { Situacao } from './treino-do-dia';

export type Acao = 'iniciar' | 'concluir' | 'descartar' | 'corrigir' | 'marcar';

export interface Falha {
  acao: Acao;
  /** A mensagem da API, quando ela explica o que houve. */
  detalhe?: string;
  /** Há marcações que não foram salvas. */
  pendentes?: true;
}

/** O aviso de algo que, afinal, aconteceu ou que já não tem pendência não vale mais. */
export function superada(
  { acao, detalhe, pendentes }: Falha,
  situacao: Situacao | null,
  temPendencia: boolean,
): boolean {
  if (pendentes) {
    return !temPendencia;
  }
  if (detalhe) {
    return false;
  }
  return (
    (acao === 'iniciar' && situacao === 'em-andamento') ||
    (acao === 'concluir' && situacao === 'concluido') ||
    (acao === 'descartar' && situacao !== 'em-andamento')
  );
}
