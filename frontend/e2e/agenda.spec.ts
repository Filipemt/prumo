import { Page, expect, test } from '@playwright/test';
import { SEMANA, evento } from '../src/app/areas/agenda/dados/testes/eventos';
import { abrirAgenda } from './api-de-agenda';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1360, height: 900 };

const LONGO = 'Devolverolivrodabibliotecacentralantesdorecesso'.repeat(3);
const hora = (hhmm: string) => `2026-12-20T${hhmm}:00-03:00`;
const LONGOS = [
  ...SEMANA,
  ...['a', 'b', 'c'].map((id) =>
    evento({ id, titulo: LONGO, inicio: hora('09:00'), fim: hora('10:00') }),
  ),
  evento({
    id: 'longo-do-dia',
    titulo: LONGO,
    diaInteiro: true,
    inicio: '2026-12-20',
    fim: '2026-12-22',
  }),
];

const TITULOS = { Dia: 'Domingo, 20', Semana: '20 – 26 dez', Mês: 'Dezembro 2026' };

/** `check` volta antes de a tela redesenhar: o título diz que a visão já é a pedida. */
async function visao(page: Page, nome: keyof typeof TITULOS): Promise<void> {
  await page.getByRole('radio', { name: nome }).check();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITULOS[nome]);
}

/** O que passa das bordas da janela: a rolagem lateral e os elementos cortados. */
const fora = (page: Page) =>
  page.evaluate(() => {
    const sobra = document.documentElement.scrollWidth - innerWidth;
    const cortados = [...document.querySelectorAll('app-agenda *')]
      .filter((no) => !no.closest('.so-leitor, app-evento'))
      .filter((no) => {
        const { left, right, width } = no.getBoundingClientRect();
        return width > 1 && (left < -0.5 || right > innerWidth + 0.5);
      }).length;
    return { sobra, cortados };
  });

for (const largura of [320, 390, 899, 900, 1360]) {
  for (const tema of ['light', 'dark'] as const) {
    test(`CA6: ${largura} px, tema ${tema}, títulos longos não saem da tela`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirAgenda(page, { tela: { width: largura, height: 844 }, eventos: LONGOS });

      for (const nome of ['Semana', 'Dia', 'Mês'] as const) {
        await visao(page, nome);
        await expect(page.getByRole('radio', { name: nome })).toBeChecked();
        await expect(page.locator('app-agenda app-evento, app-mes-compacto').first()).toBeVisible();
        expect(await fora(page), nome).toEqual({ sobra: 0, cortados: 0 });
        // Nenhum evento passa da coluna ou da célula em que está.
        const vazando = await page.evaluate(() =>
          [...document.querySelectorAll('app-evento')]
            .filter((no) => {
              const caixa = no.getBoundingClientRect();
              const dono = no.closest('li, app-mes-em-grade, .dia-todo')!.getBoundingClientRect();
              return caixa.left < dono.left - 0.5 || caixa.right > dono.right + 0.5;
            })
            .map((no) => {
              const caixa = no.getBoundingClientRect();
              const dono = no.closest('li, app-mes-em-grade, .dia-todo')!.getBoundingClientRect();
              return `${no.className} ${caixa.left}..${caixa.right} em ${dono.left}..${dono.right}`;
            }),
        );
        expect(vazando, nome).toEqual([]);
      }
    });
  }
}

for (const largura of [320, 390, 899, 900]) {
  test(`evento curto na visão Dia em ${largura} px: título e horário inteiros`, async ({
    page,
  }) => {
    const curtos = [
      evento({ id: 'meia', titulo: 'Meia hora', inicio: hora('09:00'), fim: hora('09:30') }),
      evento({ id: 'quarenta', titulo: '45 minutos', inicio: hora('11:00'), fim: hora('11:45') }),
    ];
    await abrirAgenda(page, { tela: { width: largura, height: 844 }, eventos: curtos });
    await visao(page, 'Dia');

    const blocos = page.locator('app-grade-de-horas app-evento');
    await expect(blocos).toHaveCount(2);
    for (const bloco of await blocos.all()) {
      const { y, height } = (await bloco.boundingBox())!;
      for (const parte of ['.titulo', '.detalhe']) {
        const caixa = (await bloco.locator(parte).boundingBox())!;
        expect(caixa.y, parte).toBeGreaterThanOrEqual(y - 0.5);
        expect(caixa.y + caixa.height, parte).toBeLessThanOrEqual(y + height + 0.5);
      }
    }
  });
}

test('CA4: no navegador, os simultâneos não se sobrepõem', async ({ page }) => {
  await abrirAgenda(page, { tela: COMPUTADOR });
  const caixa = async (titulo: string) =>
    (await page.locator('app-evento', { hasText: titulo }).boundingBox())!;

  const entrega = await caixa('Entrega do relatório');
  const ligacao = await caixa('Ligação com o contador');

  expect(entrega.x + entrega.width).toBeLessThanOrEqual(ligacao.x);
});

test('CA1: o botão de conectar navega a página inteira para o backend', async ({ page }) => {
  await page.route('**/api/conta/agenda/conectar', (rota) =>
    rota.fulfill({ contentType: 'text/html', body: '<title>Google simulado</title>' }),
  );
  await abrirAgenda(page, { situacao: 'DESCONECTADA' });

  await page.getByRole('link', { name: 'Conectar Google Agenda' }).click();

  await expect(page).toHaveTitle('Google simulado');
});

test('CA2 e CA3: pelo teclado, troca a visão e o período', async ({ page }) => {
  await abrirAgenda(page, { tela: COMPUTADOR });
  await page.getByRole('radio', { name: 'Semana' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dezembro 2026');

  await page.getByRole('button', { name: 'Próximo mês' }).press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Janeiro 2027');
  await page.getByRole('button', { name: 'Hoje' }).press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dezembro 2026');
});

test('área de toque: setas, visões, dias e botões têm 44 px', async ({ page }) => {
  await abrirAgenda(page, { tela: CELULAR });
  const medir = async (seletor: string) => {
    await expect(page.locator(seletor).first()).toBeVisible();
    for (const alvo of await page.locator(seletor).all()) {
      const caixa = (await alvo.boundingBox())!;
      expect(caixa.height, seletor).toBeGreaterThanOrEqual(44);
      expect(caixa.width, seletor).toBeGreaterThanOrEqual(40);
    }
  };

  await expect(page.locator('app-grade-de-horas')).toBeVisible();
  await medir('app-troca-de-mes button, app-seletor-de-visao input, app-grade-de-horas .dia');
  await visao(page, 'Dia');
  await medir('app-faixa-da-semana button');
  await visao(page, 'Mês');
  await expect(page.locator('app-mes-compacto')).toBeVisible();
  await medir('app-mes-compacto button');
});
