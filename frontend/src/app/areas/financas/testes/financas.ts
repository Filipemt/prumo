import { Provider, signal } from '@angular/core';
import type { Resumo } from '../dados/resumo';
import { TELA_LARGA } from '@nucleo/tela-larga/tela-larga';
import { Aplicacao } from '../../../testes/montar';
import { URL_DO_RESUMO } from '../dados/testes/resumo';
import { textoDe } from '../../../testes/texto';

export const INDISPONIVEL = { status: 500, statusText: 'Internal Server Error' };

/** Finanças aberta em `url`, com a primeira consulta ainda sem resposta. */
export async function abrirFinancas(url = '/financas', telaLarga = true, dubles: Provider[] = []) {
  const app = new Aplicacao([{ provide: TELA_LARGA, useValue: signal(telaLarga) }, ...dubles]);
  app.abrir(url);
  await app.comSessao();
  const tela = () => app.elemento('app-financas')!;
  const pedir = (mes?: string) => app.chamada(mes ? `${URL_DO_RESUMO}?mes=${mes}` : URL_DO_RESUMO);
  // Um mês mal formado no endereço não é enviado à API.
  const doEndereco = new URL(url, 'http://x').searchParams.get('mes');
  let pedido = await pedir(doEndereco?.match(/^\d{4}-(0[1-9]|1[0-2])$/)?.[0]);
  const responder = async (resumo: Resumo) => {
    pedido.flush(resumo);
    await app.assentar();
  };
  const falhar = async (erro = INDISPONIVEL) => {
    pedido.flush(null, erro);
    await app.assentar();
  };
  const botao = (nome: string) =>
    tela().querySelector<HTMLButtonElement>(`button[aria-label="${nome}"]`)!;
  /** Aperta "Mês anterior" ou "Próximo mês" e espera a consulta do mês pedido. */
  const mudarDeMes = async (nome: 'Mês anterior' | 'Próximo mês', mes?: string) => {
    botao(nome).click();
    await app.assentar();
    pedido = await pedir(mes);
    return pedido;
  };
  const texto = () => textoDe(tela()).replace(/\s+/g, ' ');
  const textoDos = (seletor: string) =>
    [...tela().querySelectorAll(seletor)].map((no) => textoDe(no).replace(/\s+/g, ' '));
  return {
    app,
    tela,
    primeiro: pedido,
    responder,
    falhar,
    botao,
    mudarDeMes,
    texto,
    textoDos,
    titulo: () => textoDe(tela().querySelector('h1')),
    anuncio: () => textoDe(tela().querySelector('[aria-live]')),
    indisponivel: (nome: string) => botao(nome).getAttribute('aria-disabled') === 'true',
  };
}
