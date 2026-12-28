import { Aplicacao } from '@testes/montar';
import type { Evento } from '../dados/evento';
import { evento } from '../dados/testes/eventos';
import { abrirComEventos, tocar } from './tela';

export const URL_DE_ESCRITA = '/api/agenda/eventos';

/** Evento fictício do domingo, com todos os dados preenchidos. */
export const AULA: Evento = evento({
  id: 'aula',
  titulo: 'Aula de inglês',
  inicio: '2026-12-20T19:00:00-03:00',
  fim: '2026-12-20T20:00:00-03:00',
  cor: '1',
  local: 'Escola Centro',
  descricao: 'Levar o livro.',
  linkMeet: 'https://meet.example.com/aula',
});

export const SERIE: Evento = { ...AULA, repetido: true, repeticao: 'SEMANAL' };

export const folha = (app: Aplicacao) => app.elemento('app-folha-inferior');
export const tituloDaFolha = (app: Aplicacao) => app.elemento('#folha-titulo')?.textContent?.trim();

export async function abrirEvento(app: Aplicacao, titulo = 'Aula de inglês') {
  const alvo = [...app.tela.querySelectorAll<HTMLElement>('app-evento')].find(
    (item) => item.querySelector('.titulo')?.textContent?.trim() === titulo,
  );
  alvo!.click();
  await app.assentar();
  return alvo!;
}

export async function comDetalhe(dados: Evento = AULA) {
  const app = await abrirComEventos({}, [dados]);
  await abrirEvento(app);
  return app;
}

export async function comEdicao(dados: Evento = AULA) {
  const app = await comDetalhe(dados);
  await tocar(app, 'Editar');
  return app;
}

export async function comNovo() {
  const app = await abrirComEventos({}, [AULA]);
  await tocar(app, 'Novo evento');
  return app;
}

const campo = (app: Aplicacao, nome: string) =>
  app.elemento<HTMLInputElement>(`app-folha-inferior [name="${nome}"]`)!;

export const valorDe = (app: Aplicacao, nome: string) => campo(app, nome).value;

export async function preencher(app: Aplicacao, nome: string, valor: string) {
  const controle = campo(app, nome);
  controle.value = valor;
  const tipo = controle.tagName === 'SELECT' ? 'change' : 'input';
  controle.dispatchEvent(new Event(tipo, { bubbles: true }));
  await app.assentar();
}

export async function marcar(app: Aplicacao, seletor: string) {
  app.elemento<HTMLInputElement>(`app-folha-inferior ${seletor}`)!.click();
  await app.assentar();
}

/** As opções de "em quais eventos" à vista. */
export const alcances = (app: Aplicacao) =>
  [...app.tela.querySelectorAll('app-escolha-do-alcance label')].map((no) =>
    no.textContent?.trim(),
  );

export const erroDe = (app: Aplicacao, nome: string) => {
  const id = campo(app, nome).getAttribute('aria-describedby');
  return id ? app.elemento(`#${id}`)?.textContent?.trim() : undefined;
};
