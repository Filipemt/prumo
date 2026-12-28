import { signal } from '@angular/core';
import { RELOGIO } from '@nucleo/formato/relogio';
import { TELA_DE_COMPUTADOR } from '@nucleo/tela-larga/tela-larga';
import { Aplicacao } from '@testes/montar';
import type { SituacaoDaAgenda } from '../dados/conexao';
import type { Evento } from '../dados/evento';
import { SEMANA, URL_DA_SITUACAO, URL_DOS_EVENTOS } from '../dados/testes/eventos';

export const DA_SEMANA = `${URL_DOS_EVENTOS}?inicio=2026-12-20&fim=2026-12-26`;

interface Opcoes {
  computador?: boolean;
  url?: string;
  /** Para os testes em que o tempo passa. */
  relogio?: () => Date;
}

const DOMINGO_DE_MANHA = () => new Date('2026-12-20T13:40:00Z');

/** A tela da Agenda no domingo, 20/12/2026, às 10:40 de São Paulo. */
export async function abrirAgenda(opcoes: Opcoes = {}) {
  const { computador = true, url = '/agenda', relogio = DOMINGO_DE_MANHA } = opcoes;
  const app = new Aplicacao([
    { provide: RELOGIO, useValue: relogio },
    { provide: TELA_DE_COMPUTADOR, useValue: signal(computador) },
  ]);
  app.abrir(url);
  await app.comSessao();
  return app;
}

export async function responderSituacao(app: Aplicacao, situacao: SituacaoDaAgenda) {
  (await app.chamada(URL_DA_SITUACAO)).flush({ situacao });
  await app.assentar();
}

export async function responderEventos(app: Aplicacao, url = DA_SEMANA, eventos = SEMANA) {
  (await app.chamada(url)).flush({ eventos } satisfies { eventos: Evento[] });
  await app.assentar();
}

/** Conectada e com a primeira consulta respondida. */
export async function abrirComEventos(opcoes: Opcoes = {}, eventos = SEMANA) {
  const app = await abrirAgenda(opcoes);
  await responderSituacao(app, 'CONECTADA');
  await responderEventos(app, DA_SEMANA, eventos);
  return app;
}

export async function escolherVisao(app: Aplicacao, visao: 'Dia' | 'Semana' | 'Mês') {
  const rotulo = [...app.tela.querySelectorAll<HTMLElement>('app-seletor-de-visao label')].find(
    (item) => item.textContent?.trim() === visao,
  );
  rotulo!.querySelector('input')!.click();
  await app.assentar();
}

export async function tocar(app: Aplicacao, nomeAcessivel: string) {
  const botao = [...app.tela.querySelectorAll<HTMLElement>('button')].find(
    (item) =>
      (item.getAttribute('aria-label') ?? item.textContent?.trim().replace(/\s+/g, ' ')) ===
      nomeAcessivel,
  );
  if (!botao) {
    throw new Error(`Sem o botão ${nomeAcessivel}`);
  }
  botao.click();
  await app.assentar();
}

export const titulo = (app: Aplicacao) => app.elemento('h1')?.textContent?.trim();

/** Os títulos dos eventos desenhados, na ordem do documento. */
export const eventosNaTela = (app: Aplicacao, dentro = 'app-agenda') =>
  [...app.tela.querySelectorAll(`${dentro} app-evento .titulo`)].map((no) =>
    no.textContent?.trim(),
  );
