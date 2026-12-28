import { Page, Route } from '@playwright/test';
import { FICHAS, SEMANA, semana } from '../src/app/areas/treino/dados/testes/treino';
import type { Dia, Ficha, PedidoDeFicha, Semana } from '../src/app/areas/treino/dados/ficha';
import { simularSessao } from './sessao-simulada';

export const CELULAR = { width: 390, height: 844 };
export const COMPUTADOR = { width: 1360, height: 900 };

interface Opcoes {
  tela?: { width: number; height: number };
  fichas?: Ficha[];
  semana?: Semana;
  url?: string;
}

/** Uma tela de Treino com uma API que guarda o que é gravado. Dados fictícios. */
export async function abrirTreino(page: Page, opcoes: Opcoes = {}) {
  const { tela = CELULAR, url = '/treino/fichas' } = opcoes;
  const estado = {
    fichas: structuredClone(opcoes.fichas ?? FICHAS),
    semana: structuredClone(opcoes.semana ?? SEMANA),
  };
  await page.setViewportSize(tela);
  await simularSessao(page, true);
  await page.route('**/api/treino/**', (rota: Route) => {
    const pedido = rota.request();
    const metodo = pedido.method();
    const endereco = new URL(pedido.url());
    const [recurso, id] = endereco.pathname.split('/').slice(3);
    if (recurso === 'exercicios') {
      const trecho = endereco.searchParams.get('trecho')!.toLowerCase();
      const nomes = ['Supino declinado', 'Supino inclinado com halteres', 'Supino reto'];
      return rota.fulfill({
        json: {
          exercicios: nomes
            .filter((nome) => nome.toLowerCase().includes(trecho))
            .map((nome, i) => ({ id: i, nome })),
        },
      });
    }
    if (recurso === 'semana') {
      if (metodo !== 'GET') {
        const fichas = Object.fromEntries(
          estado.semana.dias.map((d) => [d.dia, d.ficha?.id]),
        ) as Partial<Record<Dia, number>>;
        fichas[id as Dia] =
          metodo === 'PUT' ? (pedido.postDataJSON() as { fichaId: number }).fichaId : undefined;
        estado.semana = semana(fichas);
      }
      return rota.fulfill({ json: estado.semana });
    }
    if (metodo === 'GET') {
      return rota.fulfill({
        json: id ? estado.fichas.find((f) => f.id === Number(id)) : { fichas: estado.fichas },
      });
    }
    const corpo = pedido.postDataJSON() as PedidoDeFicha;
    const ficha: Ficha = {
      ...corpo,
      id: Number(id ?? 90),
      exercicios: corpo.exercicios.map((e, i) => ({ ...e, exercicioId: 100 + i })),
    };
    estado.fichas = id
      ? estado.fichas.map((f) => (f.id === ficha.id ? ficha : f))
      : [...estado.fichas, ficha];
    return rota.fulfill({ json: ficha });
  });
  await page.goto(url);
  return estado;
}
