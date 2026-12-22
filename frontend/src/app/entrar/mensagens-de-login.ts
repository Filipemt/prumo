export interface MensagemDeLogin {
  titulo: string;
  texto: string;
}

const FALHA: MensagemDeLogin = {
  titulo: 'Não foi possível entrar',
  texto: 'Algo deu errado no login com o Google. Tente de novo.',
};

/** Códigos de `?erro=` definidos no contrato da PRUMO-8. */
const MENSAGENS = new Map<string, MensagemDeLogin>([
  [
    'cancelado',
    { titulo: 'Login cancelado', texto: 'Você não concluiu o login no Google. Tente de novo.' },
  ],
  [
    'nao_autorizado',
    {
      titulo: 'Conta não autorizada',
      texto: 'Essa conta do Google não tem acesso ao Prumo. Tente com outra conta.',
    },
  ],
  ['falha', FALHA],
  [
    'indisponivel',
    {
      titulo: 'Login indisponível',
      texto: 'O login com o Google não está configurado no servidor. Tente de novo mais tarde.',
    },
  ],
  [
    'limite',
    { titulo: 'Muitas tentativas', texto: 'Espere alguns minutos antes de tentar de novo.' },
  ],
]);

export function mensagemDeLogin(codigo: string | undefined): MensagemDeLogin | null {
  return codigo ? (MENSAGENS.get(codigo) ?? FALHA) : null;
}
