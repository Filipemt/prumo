import { textoDe } from '@testes/texto';
import {
  FICHAS,
  SEMANA,
  URL_DAS_FICHAS,
  URL_DA_SEMANA,
  URL_DOS_EXERCICIOS,
} from '../dados/testes/treino';
import { abrirTreino } from './tela';

export const URL_A = `${URL_DAS_FICHAS}/1`;

export async function abrirFicha(url = '/treino/fichas/1') {
  const t = await abrirTreino(url);
  const linhas = () => [
    ...t.app.tela.querySelectorAll<HTMLElement>('li[appLinhaDeExercicioDaFicha]'),
  ];
  const nomes = () =>
    linhas().map((li) => li.querySelector('input')?.value ?? textoDe(li.querySelector('.nome')));
  const campo = (nome: string) => t.um<HTMLInputElement>(`input[name="${nome}"]`);
  const daLinha = (rotulo: string) => t.um<HTMLInputElement>(`li.aberta input[name^="${rotulo}-"]`);
  const editar = (nome: string) => t.acionar(t.um(`[aria-label="Editar “${nome}”"]`));
  const salvar = () => t.acionar(t.botao('Salvar'));
  const carregar = async () => {
    await t.responder(URL_A, FICHAS[0]);
    await t.responder(URL_DA_SEMANA, SEMANA);
  };
  /** Responde a busca de sugestões feita pelo último texto digitado. */
  const sugerir = async (nomesAchados: string[]) => {
    const pedido = await t.app.chamada((r) => r.url === URL_DOS_EXERCICIOS);
    pedido.flush({ exercicios: nomesAchados.map((nome, id) => ({ id, nome })) });
    await t.app.assentar();
    return pedido;
  };
  const opcoes = () => [...t.app.tela.querySelectorAll<HTMLElement>('[role="option"]')];
  return { ...t, linhas, nomes, campo, daLinha, editar, salvar, carregar, sugerir, opcoes };
}
