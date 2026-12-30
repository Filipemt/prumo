const guardados = new Map<string, Intl.DateTimeFormat>();

/** Um formatador por combinação: criar um a cada data de uma lista longa pesaria. */
export function formatador(
  idioma: string,
  opcoes: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const chave = `${idioma}|${JSON.stringify(opcoes)}`;
  let achado = guardados.get(chave);
  if (!achado) {
    achado = new Intl.DateTimeFormat(idioma, opcoes);
    guardados.set(chave, achado);
  }
  return achado;
}
