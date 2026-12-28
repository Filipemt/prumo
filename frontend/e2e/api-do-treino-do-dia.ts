import { Page, Route } from '@playwright/test';
import type { Hoje, Treino } from '../src/app/areas/treino/dados/sessao-de-treino';
import { FICHA_DE_HOJE } from '../src/app/areas/treino/dados/testes/sessao';
import { FICHAS, SEMANA } from '../src/app/areas/treino/dados/testes/treino';
import type { Ficha } from '../src/app/areas/treino/dados/ficha';
import { CELULAR } from './api-de-treino';
import { simularSessao } from './sessao-simulada';

interface Opcoes {
  tela?: { width: number; height: number };
  hoje?: Hoje;
  fichas?: Ficha[];
}

/** O relógio das capturas: 10h36 de um domingo em São Paulo. */
export const AGORA = new Date('2026-12-27T13:36:37Z');

/** A tela Treino com uma API que guarda o que é gravado. Dados fictícios. */
export async function abrirTreinoDoDia(page: Page, opcoes: Opcoes = {}) {
  const estado = {
    hoje: structuredClone(
      opcoes.hoje ?? { dia: '2026-12-27', ficha: FICHA_DE_HOJE, treinos: [] },
    ) as Hoje,
    fichas: opcoes.fichas ?? FICHAS,
    /** Enquanto `true`, toda gravação falha. */
    fora: false,
  };
  await page.clock.setFixedTime(AGORA);
  await page.setViewportSize(opcoes.tela ?? CELULAR);
  await simularSessao(page, true);
  await page.route('**/api/treino/**', (rota: Route) => {
    const pedido = rota.request();
    const metodo = pedido.method();
    const partes = new URL(pedido.url()).pathname.split('/').slice(3);
    const [recurso, id, sub, posicao] = partes;
    if (recurso === 'hoje') {
      return rota.fulfill({ json: estado.hoje });
    }
    if (recurso === 'fichas') {
      return rota.fulfill({ json: { fichas: estado.fichas } });
    }
    if (recurso === 'semana') {
      return rota.fulfill({ json: SEMANA });
    }
    if (recurso === 'exercicios') {
      return rota.fulfill({ json: { carga: 40 } });
    }
    if (estado.fora) {
      return rota.fulfill({ status: 500 });
    }
    if (!id) {
      const { fichaId } = pedido.postDataJSON() as { fichaId: number };
      const ficha = estado.fichas.find((f) => f.id === fichaId)!;
      const treino: Treino = {
        id: 5,
        fichaId,
        fichaNome: ficha.nome,
        dia: estado.hoje.dia,
        inicio: '2026-12-27T13:12:00Z',
        fim: null,
        duracaoSegundos: null,
        exercicios: ficha.exercicios.map((e, i) => ({
          ...e,
          posicao: i + 1,
          feito: false,
          carga: null,
          ultimaCarga: i === 0 ? 80 : null,
        })),
      };
      estado.hoje.treinos = [treino, ...estado.hoje.treinos];
      return rota.fulfill({ status: 201, json: treino });
    }
    const treino = estado.hoje.treinos.find((t) => t.id === Number(id))!;
    if (metodo === 'DELETE') {
      estado.hoje.treinos = estado.hoje.treinos.filter((t) => t !== treino);
      return rota.fulfill({ status: 204 });
    }
    if (sub === 'conclusao') {
      Object.assign(treino, { fim: '2026-12-27T14:00:00Z', duracaoSegundos: 2880 });
    } else {
      Object.assign(treino.exercicios[Number(posicao) - 1], pedido.postDataJSON());
    }
    return rota.fulfill({ json: treino });
  });
  await page.goto('/treino');
  return estado;
}
