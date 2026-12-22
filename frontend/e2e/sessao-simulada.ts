import { Page } from '@playwright/test';
import { Usuario } from '../src/app/sessao/usuario';

export const USUARIO: Usuario = { nome: 'Usuário de Teste', email: 'usuario.teste@example.com' };

/** Responde a `/api` no navegador, sem backend: estes testes olham só a tela. */
export async function simularSessao(page: Page, autenticada: boolean): Promise<void> {
  await page.route('**/api/auth/me', (rota) =>
    autenticada ? rota.fulfill({ json: USUARIO }) : rota.fulfill({ status: 401 }),
  );
}
