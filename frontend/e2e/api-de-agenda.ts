import { Page } from '@playwright/test';
import type { SituacaoDaAgenda } from '../src/app/areas/agenda/dados/conexao';
import type { Evento } from '../src/app/areas/agenda/dados/evento';
import { SEMANA, URL_DA_SITUACAO } from '../src/app/areas/agenda/dados/testes/eventos';
import { simularSessao } from './sessao-simulada';

interface Opcoes {
  tela?: { width: number; height: number };
  situacao?: SituacaoDaAgenda;
  eventos?: Evento[];
  url?: string;
}

/** A Agenda no domingo, 20/12/2026, às 10:40 de São Paulo, com a API simulada no navegador. */
export async function abrirAgenda(
  page: Page,
  { tela, situacao = 'CONECTADA', eventos = SEMANA, url = '/agenda' }: Opcoes = {},
): Promise<void> {
  if (tela) {
    await page.setViewportSize(tela);
  }
  await page.clock.setFixedTime(new Date('2026-12-20T13:40:00Z'));
  await simularSessao(page, true);
  await page.route(`**${URL_DA_SITUACAO}`, (rota) => rota.fulfill({ json: { situacao } }));
  await page.route('**/api/agenda/eventos?*', (rota) => rota.fulfill({ json: { eventos } }));
  await page.goto(url);
}
