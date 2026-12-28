import { Page, expect, test } from '@playwright/test';
import { evento } from '../src/app/areas/agenda/dados/testes/eventos';
import { abrirAgenda } from './api-de-agenda';

const LONGO = 'Devolverolivrodabibliotecacentralantesdorecesso'.repeat(3);
const LONGOS = [
  evento({
    id: 'longo',
    titulo: LONGO,
    inicio: '2026-12-20T09:00:00-03:00',
    fim: '2026-12-21T10:00:00-03:00',
    diaInteiro: false,
    local: LONGO,
    descricao: `${LONGO}\n${LONGO}`,
    linkMeet: 'https://meet.example.com/abc',
    repetido: true,
    repeticao: 'SEMANAL',
    cor: '10',
  }),
];
const CURTO = evento({
  id: 'curto',
  titulo: 'Aula de inglês',
  inicio: '2026-12-20T09:00:00-03:00',
  fim: '2026-12-20T10:00:00-03:00',
});

/** O que passa das bordas da folha, ou dela para fora da janela. */
const fora = (page: Page) =>
  page.evaluate(() => {
    const dialogo = document.querySelector('dialog')!;
    const moldura = dialogo.getBoundingClientRect();
    const cortados = [...dialogo.querySelectorAll('*')]
      .filter((no) => !no.closest('.so-leitor, svg'))
      .filter((no) => {
        const { left, right, width } = no.getBoundingClientRect();
        return width > 1 && (left < moldura.left - 0.5 || right > moldura.right + 0.5);
      })
      .map((no) => `${no.tagName} ${no.className}`);
    const janela = moldura.left < 0 || moldura.right > innerWidth || moldura.top < 0;
    return { janela, sobra: dialogo.scrollWidth - dialogo.clientWidth, cortados };
  });

const INTEIRA = { janela: false, sobra: 0, cortados: [] };

const abrirDetalhe = (page: Page) => page.locator('app-evento').first().click();

for (const largura of [320, 390, 899, 900, 1360]) {
  for (const tema of ['light', 'dark'] as const) {
    test(`CA7: ${largura} px, tema ${tema}, textos longos cabem nas folhas`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirAgenda(page, { tela: { width: largura, height: 700 }, eventos: LONGOS });

      await abrirDetalhe(page);
      await expect(page.getByRole('link', { name: 'Entrar no Google Meet' })).toBeVisible();
      expect(await fora(page), 'detalhe').toEqual(INTEIRA);

      await page.getByRole('button', { name: 'Excluir', exact: true }).click();
      await expect(page.getByRole('radio', { name: 'Todos' })).toBeVisible();
      expect(await fora(page), 'exclusão').toEqual(INTEIRA);
      await page.getByRole('button', { name: 'Voltar' }).click();

      await page.getByRole('button', { name: 'Editar' }).click();
      await page.getByRole('button', { name: /^Cor:/ }).click();
      await expect(page.getByRole('radio', { name: 'Manjericão' })).toBeChecked();
      expect(await fora(page), 'formulário com as cores').toEqual(INTEIRA);
      // O campo de várias linhas cresce para o texto inteiro ficar à vista.
      for (const nome of ['titulo', 'local', 'descricao']) {
        const escondido = await page
          .locator(`textarea[name="${nome}"]`)
          .evaluate((no) => no.scrollHeight - no.clientHeight);
        expect(escondido, nome).toBeLessThanOrEqual(1);
      }
    });
  }
}

test('área de toque: os controles das folhas têm 44 px', async ({ page }) => {
  await abrirAgenda(page, { tela: { width: 320, height: 700 }, eventos: [CURTO] });
  const medir = async (seletor: string) => {
    for (const alvo of await page.locator(seletor).all()) {
      expect((await alvo.boundingBox())!.height, seletor).toBeGreaterThanOrEqual(44);
    }
  };

  await abrirDetalhe(page);
  await medir('dialog button');
  await page.getByRole('button', { name: 'Editar' }).click();
  await page.getByRole('button', { name: /^Cor:/ }).click();
  await medir('dialog button, dialog .dia-inteiro, dialog app-opcao-de-cor label, dialog .caixa');
});

test('pelo teclado: abre o evento, cria com cor e devolve o foco', async ({ page }) => {
  await abrirAgenda(page, { tela: { width: 1360, height: 900 }, eventos: [CURTO] });
  let enviado: unknown;
  await page.route('**/api/agenda/eventos', (rota) => {
    enviado = rota.request().postDataJSON();
    return rota.fulfill({ status: 201, json: CURTO });
  });
  const alvo = page.getByRole('button', { name: /Aula de inglês/ });
  await alvo.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Aula de inglês' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(alvo).toBeFocused();

  await page.getByRole('button', { name: 'Novo evento' }).press('Enter');
  await expect(page.getByRole('textbox', { name: 'Título' })).toBeFocused();
  await page.keyboard.type('Jantar');
  await page.getByRole('textbox', { name: 'Descrição' }).focus();
  await page.keyboard.type('um');
  await page.keyboard.press('Enter');
  await page.keyboard.type('dois');
  await page.getByRole('button', { name: 'Cor: Padrão' }).press('Enter');
  await expect(page.getByRole('radio', { name: 'Padrão' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  // O Esc fechou só as cores; a folha continua.
  await expect(page.getByRole('button', { name: 'Cor: Tomate' })).toBeFocused();
  await page.getByRole('switch', { name: 'Dia inteiro' }).press('Space');
  await page.getByRole('button', { name: 'Salvar' }).press('Enter');

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Novo evento' })).toBeFocused();
  expect(enviado).toMatchObject({
    titulo: 'Jantar',
    descricao: 'um\ndois',
    cor: '11',
    diaInteiro: true,
    inicio: '2026-12-20',
  });
});

test.describe('digitando no campo', () => {
  test.use({ locale: 'pt-BR' });

  for (const dia of ['05', '09', '15']) {
    test(`CA2: o dia "${dia}" digitado na data inicial leva a final junto`, async ({ page }) => {
      await abrirAgenda(page, { tela: { width: 1360, height: 900 }, eventos: [CURTO] });
      await abrirDetalhe(page);
      await page.getByRole('button', { name: 'Editar' }).click();

      // Em pt-BR o foco entra no dia.
      await page.getByLabel('Data inicial').focus();
      await page.keyboard.type(dia);

      await expect(page.getByLabel('Data inicial')).toHaveValue(`2026-12-${dia}`);
      await expect(page.getByLabel('Data final')).toHaveValue(`2026-12-${dia}`);
    });
  }
});

for (const largura of [320, 390, 900, 1360]) {
  test(`CA7: ${largura} px, nenhum nome de cor quebra no meio`, async ({ page }) => {
    await abrirAgenda(page, { tela: { width: largura, height: 700 }, eventos: [CURTO] });
    await abrirDetalhe(page);
    await page.getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('button', { name: /^Cor:/ }).click();
    // Escolher fecha a lista, e a opção some: `check()` não teria o que conferir.
    await page.getByRole('radio', { name: 'Manjericão' }).click();
    await page.getByRole('button', { name: 'Cor: Manjericão' }).click();
    await expect(page.locator('app-opcao-de-cor')).toHaveCount(12);

    for (const nome of await page.locator('app-opcao-de-cor .nome').all()) {
      const { linhas, sobra } = await nome.evaluate((no) => {
        const altura = no.getBoundingClientRect().height;
        const caixa = no.closest('label')!;
        return {
          linhas: Math.round(altura / parseFloat(getComputedStyle(no).fontSize)),
          sobra: caixa.scrollWidth - caixa.clientWidth,
        };
      });
      expect({ linhas, sobra }, await nome.innerText()).toEqual({ linhas: 1, sobra: 0 });
    }
  });
}

for (const largura of [320, 1360]) {
  test(`CA3: ${largura} px, o aviso de "Este e os seguintes" cabe na folha`, async ({ page }) => {
    await abrirAgenda(page, {
      tela: { width: largura, height: 700 },
      eventos: [{ ...CURTO, repetido: true, repeticao: 'SEMANAL' }],
    });
    await abrirDetalhe(page);
    await page.getByRole('button', { name: 'Editar' }).click();
    await page.getByRole('button', { name: 'Salvar' }).click();
    await page.getByRole('radio', { name: 'Este e os seguintes' }).check();

    const aviso = page.getByText('nos eventos seguintes serão desfeitas');
    await expect(aviso).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Salvar' })).toBeInViewport({ ratio: 1 });
  });
}
