import { abrirComLancamentos } from './formulario';
import { textoDe } from '../../../testes/texto';

export const URL_DOS_AJUSTES = '/api/financas/ajustes';

/** Finanças carregada e a folha de um dos ajustes aberta. */
export async function abrirAjuste(
  qual: 'Ajustar saldo' | 'Ajustar saldo investido',
  { telaLarga = true } = {},
) {
  const f = await abrirComLancamentos({ telaLarga });
  const botao = [...f.tela().querySelectorAll<HTMLElement>('app-resumo-do-mes button')].find(
    (item) => (item.getAttribute('aria-label') ?? textoDe(item)) === qual,
  )!;
  await f.acionar(botao);
  const ajustes = () => f.app.http.match((pedido) => pedido.url === URL_DOS_AJUSTES);
  return { ...f, ajustes };
}
