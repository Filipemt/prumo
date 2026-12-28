import { Page, Request, Route, expect, test } from '@playwright/test';
import type { Resumo } from '../src/app/areas/financas/dados/resumo';
import { RESUMO, URL_DO_RESUMO, gasto } from '../src/app/areas/financas/dados/testes/resumo';
import {
  abrirFinancas,
  comLancamentos,
  dialogo,
  gatilho,
  preencherGasto,
} from './api-de-lancamentos';

const JA_GRAVADO =
  'Este lançamento já tinha sido gravado, e a mudança não foi salva. ' +
  'Para mudar, feche e edite o lançamento gravado.';

/**
 * Uma API que grava pela chave, como a real, e perde a primeira resposta. O que foi gravado passa a
 * vir no resumo.
 */
async function abrirPerdendoAResposta(page: Page) {
  const gravados = new Map<string, string>();
  const chaves: string[] = [];
  let resumo: Resumo = RESUMO;
  const escrita = (rota: Route, pedido: Request) => {
    const chave = pedido.headers()['idempotency-key'];
    const corpo = pedido.postData()!;
    chaves.push(chave);
    // Sem chave, cada pedido é um lançamento novo.
    const anterior = chave ? gravados.get(chave) : undefined;
    if (anterior !== undefined) {
      return anterior === corpo
        ? rota.fulfill({ status: 200, json: {} })
        : rota.fulfill({
            status: 409,
            json: { detail: JA_GRAVADO, codigo: 'LANCAMENTO_JA_GRAVADO' },
          });
    }
    gravados.set(chave ?? `sem-chave-${chaves.length}`, corpo);
    const { valor } = JSON.parse(corpo) as { valor: number };
    resumo = comLancamentos([
      gasto(90, valor, 'gravado sem resposta'),
      ...RESUMO.ultimosLancamentos,
    ]);
    return rota.abort();
  };
  await abrirFinancas(page, { escrita });
  // Registrada depois, vale no lugar da resposta fixa.
  await page.route(`**${URL_DO_RESUMO}*`, (rota) => rota.fulfill({ json: resumo }));
  await gatilho(page).click();
  await preencherGasto(page);
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo(page).getByRole('alert')).toBeVisible();
  return { gravados, chaves };
}

const gravadoNaTela = (page: Page) =>
  page.locator('li[appLinhaDeLancamento]', { hasText: 'gravado sem resposta' });

test('CA12: salvar de novo depois da resposta perdida não duplica e atualiza os valores', async ({
  page,
}) => {
  const { gravados, chaves } = await abrirPerdendoAResposta(page);

  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo(page)).toBeHidden();
  await expect(gravadoNaTela(page)).toHaveCount(1);
  expect(gravados.size).toBe(1);
  expect(chaves).toHaveLength(2);
  expect(chaves[1]).toBe(chaves[0]);
});

test('CA13: com um campo mudado, avisa que já estava gravado e não descarta a mudança', async ({
  page,
}) => {
  const { gravados } = await abrirPerdendoAResposta(page);
  await dialogo(page).getByLabel('Valor').fill('45,00');

  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo(page).getByRole('alert')).toHaveText(JA_GRAVADO);
  await expect(dialogo(page).getByLabel('Valor')).toHaveValue('45,00');
  await expect(gravadoNaTela(page)).toHaveCount(1);
  expect(gravados.size).toBe(1);
});

test('resposta perdida: ao fechar, o lançamento gravado aparece na lista', async ({ page }) => {
  await abrirPerdendoAResposta(page);
  await expect(gravadoNaTela(page)).toHaveCount(0);

  await dialogo(page).getByRole('button', { name: 'Cancelar' }).click();

  await expect(gravadoNaTela(page)).toHaveCount(1);
});

test('resposta perdida e busca que falha ao fechar: erro com "Tentar de novo"', async ({
  page,
}) => {
  await abrirPerdendoAResposta(page);
  let falhar = true;
  await page.route(`**${URL_DO_RESUMO}*`, (rota) =>
    falhar ? rota.fulfill({ status: 500 }) : rota.fallback(),
  );
  await dialogo(page).getByRole('button', { name: 'Cancelar' }).click();
  const tentar = page.getByRole('button', { name: 'Tentar de novo' });
  await expect(tentar).toBeVisible();

  falhar = false;
  await tentar.click();

  await expect(gravadoNaTela(page)).toHaveCount(1);
});
