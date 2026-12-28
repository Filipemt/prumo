import { TAMANHO_DO_TITULO } from './tarefa';

export type CampoDaTarefa = 'titulo' | 'prazo';
export type ErrosDaTarefa = Partial<Record<CampoDaTarefa, string>>;

/** O que a tela recusa antes de enviar. A API confere de novo e a resposta dela prevalece. */
export function validar(titulo: string, prazo: string, hoje: string): ErrosDaTarefa {
  const erros: ErrosDaTarefa = {};
  const texto = titulo.trim();
  if (!texto) {
    erros.titulo = 'Escreva o título da tarefa.';
  } else if (texto.length > TAMANHO_DO_TITULO) {
    erros.titulo = `Use até ${TAMANHO_DO_TITULO} caracteres.`;
  }
  if (prazo && prazo < hoje) {
    erros.prazo = 'O prazo não pode ser uma data passada.';
  }
  return erros;
}
