import type { Aviso } from '@componentes/alerta/alerta';

export type SituacaoDaAgenda = 'CONECTADA' | 'DESCONECTADA' | 'RECONECTAR';

/** Navegação de página inteira: o backend redireciona para o Google. */
export const URL_PARA_CONECTAR = '/api/conta/agenda/conectar';

const FALHAS: Record<string, Aviso> = {
  cancelada: {
    titulo: 'A conexão foi cancelada.',
    texto: 'Para ver a agenda, permita o acesso a ela na tela do Google.',
  },
  outra_conta: {
    titulo: 'Essa não é a conta com que você entrou no Prumo.',
    texto: 'Conecte a agenda da mesma conta Google do login.',
  },
  indisponivel: {
    titulo: 'A conexão com o Google Agenda não está disponível agora.',
  },
  falha: { titulo: 'Não foi possível conectar.', texto: 'Tente de novo.' },
};

/** O aviso para o `?conexao=` da volta do Google; `null` quando não há o que avisar. */
export function avisoDaConexao(resultado: string | undefined): Aviso | null {
  return resultado && Object.hasOwn(FALHAS, resultado) ? FALHAS[resultado] : null;
}
