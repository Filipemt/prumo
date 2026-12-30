import type { Provider } from '@angular/core';
import { URL_DA_SITUACAO } from '@areas/agenda/dados/testes/eventos';
import { RESUMO, URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { TAREFAS, URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import type { Ficha } from '@areas/treino/dados/ficha';
import type { Hoje } from '@areas/treino/dados/sessao-de-treino';
import { URL_DE_HOJE, hoje } from '@areas/treino/dados/testes/sessao';
import { FICHAS, SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA } from '@areas/treino/dados/testes/treino';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';

/** Hoje aberta, com os outros painéis respondidos e o treino ainda em curso. */
export async function abrirHojeComTreino(dubles: Provider[] = []) {
  const app = new Aplicacao(dubles);
  app.abrir('/');
  await app.comSessao();
  (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
  (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
  (await app.chamada(URL_DA_SITUACAO)).flush({ situacao: 'DESCONECTADA' });
  await app.assentar();

  const painel = () => app.elemento('section.treino')!;
  const texto = () => textoDe(painel()).replace(/\s+/g, ' ');
  const botao = (rotulo: string) =>
    [...painel().querySelectorAll<HTMLElement>('button, a')].find(
      (no) => textoDe(no).trim() === rotulo,
    )!;
  const acionar = async (elemento: HTMLElement) => {
    elemento.focus();
    elemento.click();
    await app.assentar();
  };
  const responder = async (url: string, corpo: unknown) => {
    (await app.chamada(url)).flush(structuredClone(corpo) as object);
    await app.assentar();
  };
  const carregar = async (resposta: Hoje = hoje(), fichas: Ficha[] = FICHAS) => {
    await responder(URL_DE_HOJE, resposta);
    await responder(URL_DAS_FICHAS, { fichas });
    await responder(URL_DA_SEMANA, SEMANA);
  };
  return { app, painel, texto, botao, acionar, responder, carregar };
}
