import { Page } from '@playwright/test';
import { URL_DA_SITUACAO } from '../src/app/areas/agenda/dados/testes/eventos';
import { RESUMO, URL_DO_RESUMO } from '../src/app/areas/financas/dados/testes/resumo';
import { TAREFAS, URL_DAS_TAREFAS } from '../src/app/areas/tarefas/dados/testes/tarefas';
import { Usuario } from '../src/app/nucleo/sessao/usuario';

export const USUARIO: Usuario = {
  nome: 'Usuário de Teste',
  email: 'usuario.teste@example.com',
  areas: { financas: true, treino: true, tarefas: true, agenda: true },
  areasEscolhidas: true,
};

/** Responde a `/api` no navegador, sem backend: estes testes olham só a tela. */
export async function simularSessao(page: Page, autenticada: boolean): Promise<void> {
  await page.route('**/api/auth/me', (rota) =>
    autenticada ? rota.fulfill({ json: USUARIO }) : rota.fulfill({ status: 401 }),
  );
  // Treino também: sem simulação o pedido iria ao que estiver na 8080, e um 401 leva a Entrar.
  await page.route('**/api/treino/**', (rota) => rota.fulfill({ status: 500 }));
  await page.route(`**${URL_DAS_TAREFAS}`, (rota) => rota.fulfill({ json: TAREFAS }));
  // Hoje consulta o resumo; um teste que precise de outra resposta registra a própria rota depois.
  await page.route(`**${URL_DO_RESUMO}`, (rota) => rota.fulfill({ json: RESUMO }));
  // E a agenda, aqui conectada e sem eventos.
  await page.route(`**${URL_DA_SITUACAO}`, (rota) =>
    rota.fulfill({ json: { situacao: 'CONECTADA' } }),
  );
  await page.route('**/api/agenda/eventos?*', (rota) => rota.fulfill({ json: { eventos: [] } }));
}
