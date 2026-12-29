import type { Aviso } from '@componentes/alerta/alerta';
import type { Acao, Falha } from '../../dados/treino-do-dia';

const NAO_DEU: Record<Acao, string> = {
  iniciar: 'Não foi possível iniciar o treino',
  concluir: 'Não foi possível concluir o treino',
  descartar: 'Não foi possível descartar o treino',
  corrigir: 'Não foi possível salvar a correção',
  marcar: 'Não foi possível salvar',
};

/** A mensagem de uma ação que falhou. */
export function avisoDaFalha({ acao, detalhe, pendentes }: Falha): Aviso {
  if (detalhe) {
    return { titulo: detalhe };
  }
  return {
    titulo: NAO_DEU[acao],
    texto: pendentes
      ? 'Há marcações ou cargas que não foram salvas.'
      : 'Verifique a conexão e tente de novo.',
  };
}
