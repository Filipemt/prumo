package dev.prumo.comum;

public enum Motivo {
  DADOS_INVALIDOS("dados inválidos"),
  NAO_AUTENTICADO("não autenticado"),
  SEM_PERMISSAO("sem permissão"),
  NAO_ENCONTRADO("não encontrado"),
  CONFLITO("conflito"),
  LIMITE_DE_TENTATIVAS("limite de tentativas"),
  ERRO_INTERNO("erro interno");

  private final String texto;

  Motivo(String texto) {
    this.texto = texto;
  }

  String texto() {
    return texto;
  }

  static Motivo de(int status) {
    return switch (status) {
      case 401 -> NAO_AUTENTICADO;
      case 403 -> SEM_PERMISSAO;
      case 404 -> NAO_ENCONTRADO;
      case 409 -> CONFLITO;
      case 429 -> LIMITE_DE_TENTATIVAS;
      default -> status < 500 ? DADOS_INVALIDOS : ERRO_INTERNO;
    };
  }
}
