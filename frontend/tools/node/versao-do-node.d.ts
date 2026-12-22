export function conferirVersaoDoNode(versaoEmUso: string, conteudoDoNvmrc: string): string | null;

export function exigirVersaoDoNode(
  versaoEmUso: string,
  conteudoDoNvmrc: string,
  encerrar: (erro: string) => void,
): void;

export function deveConferirNoComando(comandoDoNpm: string | undefined): boolean;

export function aplicarConferenciaDoNode(processo: {
  comandoDoNpm: string | undefined;
  versaoEmUso: string;
  lerNvmrc: () => string;
  encerrar: (erro: string) => void;
}): void;
