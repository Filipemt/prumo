import type { Provider } from '@angular/core';
import { RELOGIO } from '@nucleo/formato/relogio';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';

/** Domingo, 27 de dezembro de 2026, 23h30 em São Paulo (já segunda em UTC). */
const AGORA = new Date('2026-12-28T02:30:00Z');

/** Uma tela de Treino aberta, com as leituras ainda sem resposta. */
export async function abrirTreino(url: string, dubles: Provider[] = []) {
  const app = new Aplicacao([{ provide: RELOGIO, useValue: () => AGORA }, ...dubles]);
  app.abrir(url);
  await app.comSessao();

  const texto = () => textoDe(app.tela.querySelector('main')).replace(/\s+/g, ' ');
  const botao = (rotulo: string) =>
    [...app.tela.querySelectorAll<HTMLElement>('main button, main a')].find(
      (no) => textoDe(no).trim() === rotulo,
    )!;
  const um = <T extends HTMLElement = HTMLElement>(seletor: string) => app.elemento<T>(seletor)!;

  async function responder(endereco: string, corpo: unknown) {
    (await app.chamada(endereco)).flush(structuredClone(corpo) as object);
    await app.assentar();
  }
  async function falhar(endereco: string, status = 500, corpo: object | null = null) {
    (await app.chamada(endereco)).flush(corpo, { status, statusText: 'Falha' });
    await app.assentar();
  }
  async function acionar(elemento: HTMLElement) {
    elemento.focus();
    elemento.click();
    await app.assentar();
  }
  async function digitar(campo: HTMLElement, valor: string) {
    (campo as HTMLInputElement).value = valor;
    campo.dispatchEvent(new Event('input'));
    await app.assentar();
  }
  async function teclar(campo: HTMLElement, key: string) {
    const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    campo.dispatchEvent(evento);
    await app.assentar();
    return evento;
  }

  return { app, texto, botao, um, responder, falhar, acionar, digitar, teclar };
}
