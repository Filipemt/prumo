import type { Provider } from '@angular/core';
import { CONCLUIDO, URL_DAS_SESSOES, URL_DE_HOJE, hoje } from '../dados/testes/sessao';
import { FICHAS, SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA } from '../dados/testes/treino';
import type { Ficha } from '../dados/ficha';
import type { Hoje } from '../dados/sessao-de-treino';
import { abrirTreino } from './tela';

export { CONCLUIDO, URL_DAS_SESSOES, URL_DE_HOJE, hoje };

/** A tela Treino aberta; `carregar` responde as três leituras. */
export async function abrirTreinoDoDia(dubles: Provider[] = []) {
  const t = await abrirTreino('/treino', dubles);
  async function carregar(resposta: Hoje = hoje(), fichas: Ficha[] = FICHAS) {
    await t.responder(URL_DE_HOJE, resposta);
    await t.responder(URL_DAS_FICHAS, { fichas });
    await t.responder(URL_DA_SEMANA, SEMANA);
  }
  const linhas = () => [...t.app.tela.querySelectorAll<HTMLElement>('li[appLinhaDeExercicio]')];
  const carga = (n: number) => linhas()[n].querySelector<HTMLInputElement>('input[type="text"]')!;
  const marca = (n: number) =>
    linhas()[n].querySelector<HTMLInputElement>('input[type="checkbox"]')!;
  const folha = () => t.app.elemento('dialog');
  const titulo = () => t.um('h1').textContent!.trim();
  /** Digita e sai do campo, como no navegador. */
  async function preencher(campo: HTMLInputElement, valor: string) {
    await t.digitar(campo, valor);
    campo.dispatchEvent(new Event('change'));
    await t.app.assentar();
  }
  return { ...t, carregar, linhas, carga, marca, folha, titulo, preencher };
}
