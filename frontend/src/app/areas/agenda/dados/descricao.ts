/** As marcas que o editor do Google Agenda escreve. Um "<" solto não é HTML. */
const HTML =
  /<\/?(a|b|i|u|s|br|p|div|span|ul|ol|li|strong|em|h[1-6]|font|table|html-blob)\b[^<>]*>/i;
const BLOCOS = 'p, div, li, ul, ol, h1, h2, h3, h4, h5, h6, table, tr';

/**
 * A descrição como texto puro: o HTML do Google nunca é desenhado. O `DOMParser` monta um
 * documento à parte, que não executa script nem busca imagem.
 */
export function textoDaDescricao(descricao: string | null): string {
  if (!descricao || !HTML.test(descricao)) {
    return descricao ?? '';
  }
  const { body } = new DOMParser().parseFromString(descricao, 'text/html');
  body.querySelectorAll('script, style').forEach((no) => no.remove());
  body.querySelectorAll('a[href]').forEach((link) => {
    const endereco = link.getAttribute('href')!;
    if (/^https?:/i.test(endereco) && link.textContent !== endereco) {
      link.append(` (${endereco})`);
    }
  });
  body.querySelectorAll('br').forEach((quebra) => quebra.replaceWith('\n'));
  body.querySelectorAll(BLOCOS).forEach((bloco) => {
    bloco.before('\n');
    bloco.after('\n');
  });
  return (body.textContent ?? '').replace(/\n{2,}/g, '\n').trim();
}
