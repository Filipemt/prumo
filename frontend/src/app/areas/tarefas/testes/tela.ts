import { TAREFAS, URL_DAS_TAREFAS } from '../dados/testes/tarefas';
import type { TarefasDoDia } from '../dados/tarefa';
import type { Provider } from '@angular/core';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';

/** A tela Tarefas aberta, com a primeira leitura ainda sem resposta. */
export async function abrirTarefas(dubles: Provider[] = []) {
  const app = new Aplicacao(dubles);
  app.abrir('/tarefas');
  await app.comSessao();
  const tela = () => app.elemento('app-tarefas')!;
  const secao = (nome: 'Diárias' | 'Avulsas') =>
    [...tela().querySelectorAll<HTMLElement>('app-secao-de-tarefas')].find(
      (no) => textoDe(no.querySelector('h2')) === nome,
    )!;

  const leitura = () => app.chamada(URL_DAS_TAREFAS);
  async function responder(tarefas: TarefasDoDia = TAREFAS) {
    (await leitura()).flush(structuredClone(tarefas));
    await app.assentar();
  }
  async function falhar(url = URL_DAS_TAREFAS, status = 500, corpo: object | null = null) {
    (await app.chamada(url)).flush(corpo, { status, statusText: 'Falha' });
    await app.assentar();
  }
  async function acionar(elemento: HTMLElement) {
    elemento.focus();
    elemento.click();
    await app.assentar();
  }
  async function digitar(campo: HTMLInputElement | HTMLTextAreaElement, texto: string) {
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    await app.assentar();
  }
  /** O que o Enter faz no navegador. */
  async function enviar(dentro: HTMLElement) {
    dentro.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await app.assentar();
  }

  return {
    app,
    tela,
    secao,
    responder,
    falhar,
    acionar,
    digitar,
    enviar,
    titulos: (nome: 'Diárias' | 'Avulsas') =>
      [...secao(nome).querySelectorAll('li .titulo')].map(textoDe),
    linha: (titulo: string) =>
      [...tela().querySelectorAll<HTMLElement>('li')].find(
        (li) => textoDe(li.querySelector('.titulo')) === titulo,
      )!,
    campo: (nome: 'Diárias' | 'Avulsas') =>
      secao(nome).querySelector<HTMLInputElement>('input[name="titulo"]')!,
    prazo: () => secao('Avulsas').querySelector<HTMLInputElement>('input[type="date"]')!,
    botao: (rotulo: string) =>
      [...tela().querySelectorAll('button')].find((b) => textoDe(b) === rotulo)!,
    dialogo: () => tela().querySelector<HTMLElement>('dialog'),
    texto: () => textoDe(tela()).replace(/\s+/g, ' '),
  };
}
