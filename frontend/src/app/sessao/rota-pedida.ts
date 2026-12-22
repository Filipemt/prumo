// Guarda só o caminho pedido, para voltar a ele depois do Google. Nenhum token passa por aqui.
const CHAVE = 'prumo.rota-pedida';

/** Caminho da própria aplicação: começa com uma só barra e não é a tela Entrar. */
function ehRotaInterna(url: string): boolean {
  return /^\/(?!\/)/.test(url) && !url.includes('\\') && !url.startsWith('/entrar');
}

/** Pedir Hoje ("/") descarta o que estava guardado: é o destino padrão. */
export function guardarRotaPedida(url: string): void {
  if (url !== '/' && ehRotaInterna(url)) {
    sessionStorage.setItem(CHAVE, url);
  } else {
    descartarRotaPedida();
  }
}

export function retirarRotaPedida(): string | null {
  const url = sessionStorage.getItem(CHAVE);
  descartarRotaPedida();
  return url !== null && ehRotaInterna(url) ? url : null;
}

export function descartarRotaPedida(): void {
  sessionStorage.removeItem(CHAVE);
}
